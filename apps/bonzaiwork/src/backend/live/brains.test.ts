import { describe, expect, it } from "vitest";

import { BackendError } from "../types";
import { createBrainsClient, readBrainStatus, readShare, readSharedFiles } from "./brains";
import type { RequestOptions } from "./http";

type Call = { path: string; options: RequestOptions | undefined };

function client(replies: Record<string, unknown>) {
  const calls: Call[] = [];
  const brains = createBrainsClient(async (path, options) => {
    calls.push({ path, options });
    const key = Object.keys(replies).find((prefix) => path.startsWith(prefix));
    const reply = key === undefined ? undefined : replies[key];
    if (reply instanceof Error) throw reply;
    return reply;
  });
  return { brains, calls };
}

describe("brain status", () => {
  it("reads every field and fills the gaps", () => {
    expect(readBrainStatus({ state: "behind", kind: "shared", behind: 2, remote: "git@gitlab.com:team/brein.git", excluded: ["Dagboek"] })).toEqual({
      kind: "shared",
      state: "behind",
      remote: "git@gitlab.com:team/brein.git",
      branch: "main",
      ahead: 0,
      behind: 2,
      lastSyncAt: null,
      conflictFiles: [],
      merging: false,
      error: null,
      errorCode: null,
      errorData: null,
      repairable: false,
      fixInNotes: false,
      unshared: [],
      notices: [],
      excluded: ["Dagboek"],
    });
  });

  it("reads the codes and data the server sends beside its sentence, as the server names them (fase 7: B1.3, A28)", () => {
    const status = readBrainStatus({
      state: "error", kind: "shared", errorCode: "keep_too_much", error: "De zin van de server.",
      errorData: { found: { files: 900, bytes: 10 }, limit: { files: 500, bytes: 20 }, unknown: 1 },
      notices: [{ code: "kept_shared", folder: "_bewaard/20261216-0336" }, { code: "not_restored" }, { code: "nonsense" }, { code: "kept_copies" }],
    });
    expect(status).toMatchObject({
      errorCode: "keep_too_much", error: "De zin van de server.",
      errorData: { found: { files: 900, bytes: 10 }, limit: { files: 500, bytes: 20 } },
      notices: [{ code: "kept_shared", folder: "_bewaard/20261216-0336" }, { code: "not_restored" }],
    });
  });

  it("reads how the team knowledge is linked, per brain in the list (A27, A29)", async () => {
    const { brains } = client({
      "/bonzaiwork/brains": {
        brains: [
          { workspaceId: "w1", path: "/a", status: { state: "synced", kind: "shared" }, link: { state: "blocked", blockedBy: "link_taken", skipped: [{ kind: "skill", name: "deploy" }, { kind: "x", name: "y" }] } },
          { workspaceId: "w2", path: "/b", status: { state: "synced", kind: "personal" }, link: null },
        ],
      },
    });
    expect((await brains.list()).brains).toMatchObject([
      { projectId: "w1", link: { state: "blocked", blockedBy: "link_taken", skipped: [{ kind: "skill", name: "deploy" }] } },
      { projectId: "w2", link: null },
    ]);
  });

  it("reads the kind of each change in the history; an unknown kind is none (B1.5)", async () => {
    const { brains } = client({ "/bonzaiwork/brains/w1/history": { entries: [{ commit: "a", kind: "note_restored", files: ["x.md"] }, { commit: "b", kind: "nonsense" }] } });
    expect((await brains.history("w1")).map((entry) => entry.kind)).toEqual(["note_restored", null]);
  });

  it("refuses an unknown state", () => {
    expect(readBrainStatus({ state: "exploded" })).toBeNull();
    // A server that still asks for trust (before its own cleanup) must not break a screen: the state is simply unknown.
    expect(readBrainStatus({ state: "needs_trust", kind: "shared" })).toBeNull();
    expect(readBrainStatus(null)).toBeNull();
  });
});

describe("files of a shared layer", () => {
  it("puts _gedeeld/ before each path and marks them shared (the server leaves out hidden paths)", () => {
    expect(readSharedFiles({ files: [{ path: "AGENTS.md", bytes: 4, updatedAt: 7 }, { path: "_system/Index.md" }, { bytes: 3 }] })).toEqual([
      { path: "_gedeeld/AGENTS.md", bytes: 4, updatedAt: 7, layer: "shared" },
      { path: "_gedeeld/_system/Index.md", bytes: 0, updatedAt: 0, layer: "shared" },
    ]);
    expect(readSharedFiles(null)).toEqual([]);
  });

  it("leaves out a path with an empty part: never _gedeeld//x", () => {
    const files = ["/AGENTS.md", "kennis//notitie.md", "kennis/", "", "goed.md"].map((path) => ({ path, bytes: 1, updatedAt: 1 }));
    expect(readSharedFiles({ files }).map((file) => file.path)).toEqual(["_gedeeld/goed.md"]);
  });
});

describe("brains client", () => {
  it("lists brains with their project", async () => {
    const { brains } = client({ "/bonzaiwork/brains": { brains: [{ workspaceId: "w1", path: "/x", status: { state: "synced" } }, { workspaceId: "w2", status: { state: "?" } }] } });
    const listed = (await brains.list()).brains;
    expect(listed.map((entry) => [entry.projectId, entry.path, entry.status.state])).toEqual([["w1", "/x", "synced"]]);
  });

  it("maps a failed check, and a bad link to the link problem", async () => {
    const unknown = client({ "/bonzaiwork/brains/check-remote": { ok: false, problem: "host_unknown", message: "Onbekend", host: { name: "git.example", fingerprints: ["SHA256:abc"] } } });
    expect(await unknown.brains.checkRemote("git@git.example:a/b.git")).toEqual({
      ok: false, sshUrl: null, name: null, problem: "host_unknown", message: "Onbekend", host: { name: "git.example", fingerprints: ["SHA256:abc"] },
    });
    const bad = client({ "/bonzaiwork/brains/check-remote": new BackendError("link_invalid", "x", 400) });
    expect(await bad.brains.checkRemote("hallo")).toMatchObject({ ok: false, problem: "link" });
  });

  it("asks the server to fetch a shared layer for this project, with the host token", async () => {
    const { brains, calls } = client({ "/bonzaiwork/brains/w1/shared": { jobId: "job_1" } });
    expect(await brains.addShared("w1", "git@gitlab.com:team/brein.git")).toEqual({ jobId: "job_1" });
    expect(calls[0]).toMatchObject({ path: "/bonzaiwork/brains/w1/shared", options: { method: "POST", body: { url: "git@gitlab.com:team/brein.git" }, host: true } });
  });

  it("does not take an answer without a job for a started fetch", async () => {
    const { brains } = client({ "/bonzaiwork/brains/w1/shared": {} });
    expect(await brains.addShared("w1", "git@gitlab.com:team/brein.git").catch((error: unknown) => error)).toMatchObject({ code: "invalid_response" });
  });

  it("passes on what the server refuses about a shared layer", async () => {
    const taken = client({ "/bonzaiwork/brains/w1/shared": new BackendError("already_shared", "Dit project heeft al een gedeelde laag.", 409) });
    expect(await taken.brains.addShared("w1", "git@gitlab.com:team/brein.git").catch((error: unknown) => error)).toMatchObject({ code: "already_shared", status: 409 });
  });

  it("says a fetch is gone when the server restarted (404 job_not_found)", async () => {
    const { brains } = client({ "/bonzaiwork/brains/jobs/": new BackendError("job_not_found", "Dit ophalen bestaat niet meer.", 404) });
    expect(await brains.job("job_1").catch((error: unknown) => error)).toMatchObject({ code: "job_not_found" });
  });

  it("removes a shared layer with the host token, and reads no mode or proposal of it", async () => {
    const { brains, calls } = client({ "/bonzaiwork/brains/w1": {} });
    await brains.unregister("w1");
    expect(calls[0]).toMatchObject({ path: "/bonzaiwork/brains/w1", options: { method: "DELETE", host: true } });
    expect(readBrainStatus({ state: "synced", kind: "shared", mode: "proposal", proposal: { branch: "x" } })).not.toHaveProperty("mode");
    expect(readBrainStatus({ state: "synced", kind: "shared", proposal: { branch: "x" } })).not.toHaveProperty("proposal");
  });

  it("waits for a fetch to finish", async () => {
    const { brains } = client({ "/bonzaiwork/brains/jobs/": { state: "failed", error: "Geen toegang", problem: "no_access" } });
    // The code goes along: the app says it from copy.ts where it has a sentence for it.
    expect(await brains.job("job_1")).toEqual({ state: "failed", problem: "no_access", error: "Geen toegang", status: null });
  });

  it("reads the status of a finished fetch: the shared layer, linked", async () => {
    const { brains } = client({ "/bonzaiwork/brains/jobs/": { state: "done", error: null, problem: null, status: { state: "synced", kind: "shared", remote: "git@gitlab.com:team/brein.git" } } });
    expect(await brains.job("job_1")).toMatchObject({ state: "done", error: null, status: { kind: "shared", state: "synced" } });
  });

  it("keeps the status of a pull, so a failed update is not called updated", async () => {
    const { brains } = client({ "/bonzaiwork/brains/w1/pull": { waited: "updated", status: { state: "offline", error: "Je bent offline." }, personal: null } });
    expect(await brains.prepare("w1", "")).toMatchObject({ waited: "updated", status: { state: "offline", error: "Je bent offline." } });
  });

  it("reads the author settings", async () => {
    // Never a suggestion, even from a server that still sends one (C6).
    const { brains } = client({ "/bonzaiwork/brains/settings": { author: null, suggested: { name: "Jij", email: "jij@example.com" } } });
    expect(await brains.author()).toEqual({ author: null });
  });
});

describe("proposals", () => {
  it("reads a preference and a change to USER.md or SOUL.md; an unknown file is left out", async () => {
    const { brains } = client({
      "/bonzaiwork/brains/proposals": {
        proposals: [
          { id: "pref_1", preference: "Kort.", reason: null, at: 1 },
          { id: "ident_1", preference: "- Werkt vier dagen.", reason: "Zei je in Weekplanning", at: 2, file: "USER.md", replaces: "- Werkt fulltime." },
          { id: "ident_2", preference: "- Antwoord eerst.", reason: null, at: 3, file: "SOUL.md", replaces: null },
          { id: "ident_3", preference: "x", reason: null, at: 4, file: "AGENTS.md", replaces: null },
        ],
      },
    });
    expect(await brains.proposals()).toEqual([
      { id: "pref_1", preference: "Kort.", reason: null, at: 1, file: null, replaces: null },
      { id: "ident_1", preference: "- Werkt vier dagen.", reason: "Zei je in Weekplanning", at: 2, file: "USER.md", replaces: "- Werkt fulltime." },
      { id: "ident_2", preference: "- Antwoord eerst.", reason: null, at: 3, file: "SOUL.md", replaces: null },
    ]);
  });
});

describe("dreaming", () => {
  it("reads the switch and the dream's routine, and turns it on with the host token", async () => {
    const { brains, calls } = client({
      "/bonzaiwork/brains/dreaming": {
        enabled: true, killed: false, available: true, personal: true, coveredUntil: "2026-12-07T02:10:00.000Z",
        routine: { id: "rtn_1", state: "active", model: "gpt-6-luna", nextRunAt: 1_800_000_000_000 },
      },
    });
    expect(await brains.dreaming()).toEqual({
      enabled: true, killed: false, available: true, coveredUntil: Date.parse("2026-12-07T02:10:00.000Z"),
      routine: { id: "rtn_1", paused: false, model: "gpt-6-luna", nextRunAt: 1_800_000_000_000 },
    });
    await brains.setDreaming(true);
    expect(calls.at(-1)?.options).toMatchObject({ method: "PUT", body: { enabled: true }, host: true });
  });

  it("an older server without the switch: not available, never on", async () => {
    const { brains } = client({ "/bonzaiwork/brains/dreaming": new BackendError("not_found", "x", 404) });
    expect(await brains.dreaming()).toEqual({ enabled: false, killed: false, available: false, coveredUntil: null, routine: null });
  });

  it("a paused routine reads as paused", async () => {
    const { brains } = client({ "/bonzaiwork/brains/dreaming": { enabled: true, routine: { id: "rtn_1", state: "inactive", model: null, nextRunAt: null } } });
    expect((await brains.dreaming()).routine).toEqual({ id: "rtn_1", paused: true, model: null, nextRunAt: null });
  });
});

describe("share proposals", () => {
  const wire = {
    id: "share_0123456789ab", projectId: "p1", chatId: "c1", title: "Notulen vergadering", version: "abc", at: 5, state: "open",
    author: { name: "Een collega", email: "collega@example.invalid" },
    notes: [{ path: "10 Projects/Alfa/Overleg.md", content: "# Overleg\n", previous: null, appends: false }, { path: "taken.md", content: "- [ ] x\n", previous: "", appends: true }],
    outcome: null,
  };
  it("reads the list; an empty list and an unreadable entry give nothing", async () => {
    const { brains } = client({ "/bonzaiwork/brains/shares": { shares: [wire, { id: "share_x", state: "open" }, { ...wire, id: "share_y", state: "exploded" }] } });
    // A readable entry comes through as it is on the wire.
    expect(await brains.shares()).toEqual([{ ...wire, waitingFor: null }]);
    expect(await client({ "/bonzaiwork/brains/shares": { shares: [] } }).brains.shares()).toEqual([]);
  });

  it("reads an outcome with its problem, and no author as null", () => {
    const outcome = { at: 9, commit: null, problem: "conflict", path: "taken.md", line: null, by: "Een collega", keptIn: "Niet gedeeld/2026-12-15", later: true };
    expect(readShare({ ...wire, author: null, state: "conflict", notes: [], outcome })).toMatchObject({ author: null, state: "conflict", notes: [], outcome });
    // A code the app does not know reads as unknown, never as no problem (frontend-contract).
    expect(readShare({ ...wire, state: "failed", outcome: { at: 1, problem: "nonsense" } })?.outcome).toMatchObject({ problem: "unknown", later: false, keptIn: null });
    expect(readShare({ ...wire, state: "failed", outcome: { at: 1, problem: "restarted" } })?.outcome?.problem).toBe("restarted");
    expect(readShare({ ...wire, state: "waiting", waitingFor: "layer" })?.waitingFor).toBe("layer");
    expect(readShare({ ...wire, state: "waiting" })?.waitingFor).toBe("connection");
    expect(readShare({ ...wire, state: "open", waitingFor: "layer" })?.waitingFor).toBeNull();
  });

  it("decides with the version and the host token, waits long, and reads the outcome", async () => {
    const { brains, calls } = client({ "/bonzaiwork/brains/proposals/share_0123456789ab": { share: { ...wire, state: "shared", outcome: { at: 7, commit: "abc1234", problem: null, path: null, line: null, by: null, keptIn: null, later: false } } } });
    const done = await brains.decideShare("share_0123456789ab", "accept", "abc");
    expect(done.state).toBe("shared");
    expect(done.outcome?.commit).toBe("abc1234");
    expect(calls.at(-1)).toEqual({ path: "/bonzaiwork/brains/proposals/share_0123456789ab", options: { method: "POST", body: { decision: "accept", version: "abc" }, timeoutMs: 240_000, host: true } });
  });

  it("an unreadable answer is an error, never a made-up proposal", async () => {
    const { brains } = client({ "/bonzaiwork/brains/proposals/": { ok: true } });
    await expect(brains.decideShare("share_x", "reject", "abc")).rejects.toMatchObject({ code: "invalid_response" });
  });

  it("passes the server's refusal on", async () => {
    const { brains } = client({ "/bonzaiwork/brains/proposals/": new BackendError("proposal_not_found", "x", 404) });
    await expect(brains.decideShare("share_x", "accept", "abc")).rejects.toMatchObject({ code: "proposal_not_found", status: 404 });
  });
});

describe("what the server found in its own files (G82, G89)", () => {
  it("reads storage beside the brains; an unknown file or code is left out", async () => {
    const { brains } = client({
      "/bonzaiwork/brains": {
        brains: [],
        storage: [{ file: "brains.json", code: "restored" }, { file: "shares.json", code: "kept_aside" }, { file: "x.json", code: "lost" }, { file: "proposals.json", code: "gone" }],
      },
    });
    expect(await brains.list()).toEqual({ brains: [], storage: [{ file: "brains.json", code: "restored" }, { file: "shares.json", code: "kept_aside" }] });
  });

  it("is empty after a normal start, also when the server sends none", async () => {
    const { brains } = client({ "/bonzaiwork/brains": { brains: [] } });
    expect((await brains.list()).storage).toEqual([]);
  });
});

describe("a server with another key (G96)", () => {
  const keys = { host: "[git.example]:2222", offered: ["256 SHA256:nieuw git.example (ED25519)"], known: ["256 SHA256:oud git.example (ED25519)"] };

  it("reads hostKeys from errorData; null while the server still checks", () => {
    expect(readBrainStatus({ state: "error", kind: "shared", errorCode: "host_changed", errorData: { hostKeys: keys } })?.errorData).toEqual({ hostKeys: keys });
    expect(readBrainStatus({ state: "error", kind: "shared", errorCode: "host_changed", errorData: null })?.errorData).toBeNull();
  });

  it("confirms with exactly what was shown, and gives the status of the answer", async () => {
    const { brains, calls } = client({ "/bonzaiwork/brains/w1/host-key": { status: { state: "synced", kind: "shared" } } });
    expect(await brains.confirmHostKey("w1", keys.offered)).toMatchObject({ kind: "confirmed", status: { state: "synced" } });
    expect(calls[0]?.options).toMatchObject({ method: "POST", body: { fingerprints: keys.offered } });
  });

  it("gives what the server offers now on a mismatch, and says when the key had not changed", async () => {
    const mismatch = client({ "/bonzaiwork/brains/w1/host-key": new BackendError("host_key_mismatch", "x", 409, null, { code: "host_key_mismatch", offered: ["256 SHA256:anders"] }) });
    expect(await mismatch.brains.confirmHostKey("w1", keys.offered)).toEqual({ kind: "mismatch", offered: ["256 SHA256:anders"] });
    const same = client({ "/bonzaiwork/brains/w1/host-key": new BackendError("host_not_changed", "x", 409) });
    expect(await same.brains.confirmHostKey("w1", keys.offered)).toEqual({ kind: "not_changed" });
  });
});
