import { describe, expect, it } from "vitest";

import { BackendError } from "../types";
import { createBrainsClient, readBrainStatus } from "./brains";
import type { RequestOptions } from "./http";

type Call = { path: string; options: RequestOptions | undefined };

function client(replies: Record<string, unknown>, folder = "/Users/jij/BonzaiWork") {
  const calls: Call[] = [];
  const brains = createBrainsClient(
    async (path, options) => {
      calls.push({ path, options });
      const key = Object.keys(replies).find((prefix) => path.startsWith(prefix));
      const reply = key === undefined ? undefined : replies[key];
      if (reply instanceof Error) throw reply;
      return reply;
    },
    async (target) => target.folderPath ?? `${folder}/${target.name}`,
  );
  return { brains, calls };
}

describe("brain status", () => {
  it("reads every field and fills the gaps", () => {
    expect(readBrainStatus({ state: "behind", kind: "project", behind: 2, remote: "git@gitlab.com:team/brein.git", excluded: ["Dagboek"], pendingTrust: [{ path: "opencode.json", kind: "config", mcpServers: ["crm"] }, { path: "x", kind: "weird" }] })).toEqual({
      kind: "project",
      state: "behind",
      mode: "auto",
      remote: "git@gitlab.com:team/brein.git",
      branch: "main",
      ahead: 0,
      behind: 2,
      lastSyncAt: null,
      conflictFiles: [],
      conflictBy: null,
      merging: false,
      error: null,
      repairable: false,
      fixInNotes: false,
      pendingTrust: [{ path: "opencode.json", kind: "config", mcpServers: ["crm"] }],
      unshared: [],
      warnings: [],
      excluded: ["Dagboek"],
      proposal: null,
      outdated: [],
    });
  });

  it("refuses an unknown state", () => {
    expect(readBrainStatus({ state: "exploded" })).toBeNull();
    expect(readBrainStatus(null)).toBeNull();
  });
});

describe("outdated starter files", () => {
  it("a template item keeps its path, dates and flags; an unknown kind or a missing date is dropped", () => {
    const status = readBrainStatus({
      state: "synced", kind: "project", mode: "auto", remote: null, branch: "main",
      outdated: [
        { kind: "template", name: "HARNESS/vault/capture.md", from: "2026-11-01", to: "2026-12-04", modified: false, missing: false },
        { kind: "template", name: "HARNESS/vault/review.md", from: null, to: "2026-12-04", missing: true },
        { kind: "plugin", name: "x", to: "1.0.0" },
        { kind: "template", name: "AGENTS.md" },
      ],
    });
    expect(status?.outdated).toEqual([
      { kind: "template", name: "HARNESS/vault/capture.md", from: "2026-11-01", to: "2026-12-04", modified: false, missing: false },
      { kind: "template", name: "HARNESS/vault/review.md", from: null, to: "2026-12-04", modified: false, missing: true },
    ]);
  });
});

describe("brains client", () => {
  it("lists brains with their project", async () => {
    const { brains } = client({ "/bonzaiwork/brains": { brains: [{ workspaceId: "w1", path: "/x", status: { state: "synced" } }, { workspaceId: "w2", status: { state: "?" } }] } });
    const listed = await brains.list();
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

  it("clones into the default folder when none was chosen", async () => {
    const { brains, calls } = client({ "/bonzaiwork/brains/clone": { jobId: "job_1" } });
    expect(await brains.clone("git@gitlab.com:team/brein.git", { folderPath: null, name: "Sales" })).toEqual({ jobId: "job_1", folderPath: "/Users/jij/BonzaiWork/Sales" });
    expect(calls[0]?.options?.body).toEqual({ url: "git@gitlab.com:team/brein.git", folderPath: "/Users/jij/BonzaiWork/Sales" });
    expect(calls[0]?.options?.host).toBe(true);
  });

  it("waits for a clone job to finish", async () => {
    const { brains } = client({ "/bonzaiwork/brains/jobs/": { state: "failed", error: "Geen toegang" } });
    expect(await brains.job("job_1")).toEqual({ state: "failed", error: "Geen toegang", status: null });
  });

  it("keeps the status of a pull, so a failed update is not called updated", async () => {
    const { brains } = client({ "/bonzaiwork/brains/w1/pull": { waited: "updated", status: { state: "offline", error: "Je bent offline." }, personal: null } });
    expect(await brains.prepare("w1", "")).toMatchObject({ waited: "updated", status: { state: "offline", error: "Je bent offline." } });
  });

  it("reads a concept and the author settings", async () => {
    const { brains } = client({
      "/bonzaiwork/brains/w1/concept": { concept: { type: "Concept", title: "Korting", status: "stable", stale: true, tier: "human", verified: [{ by: "Sanne", at: "2026-10-01" }], sources: [{ title: "Prijslijst" }] } },
      "/bonzaiwork/brains/settings": { author: null, suggested: { name: "Jij", email: "jij@example.com" } },
    });
    expect(await brains.concept("w1", "knowledge/korting.md")).toMatchObject({ title: "Korting", status: "stable", stale: true, tier: "human", sources: [{ title: "Prijslijst" }] });
    expect(await brains.author()).toEqual({ author: null, suggested: { name: "Jij", email: "jij@example.com" }, existingFolder: false });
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

describe("skills van je team (PR C)", () => {
  it("reads the team repository and items from it; the repo's actions go to the host with their timeouts", async () => {
    const { brains, calls } = client({
      "/bonzaiwork/harness/repo": { repo: { remote: "git@gitlab.com:team/skills.git", version: "2.1.0", status: { state: "needs_trust", kind: "project", mode: "read_only", pendingTrust: [{ path: "agents/verkoop.md", kind: "agent" }] } } },
      "/bonzaiwork/harness": {
        version: "1.2.0", personal: "w9",
        items: [
          { kind: "skill", name: "offerte-check", source: "repo", version: "2.1.0", description: "Controle" },
          { kind: "skill", name: "brein-mensen", source: "bundled", version: "1.2.0", description: "Mensen" },
          { kind: "skill", name: "klantmail", source: "personal", version: null, description: "" },
        ],
        repo: { remote: "git@gitlab.com:team/skills.git", version: "2.1.0", status: { state: "synced", kind: "project", mode: "read_only" } },
      },
    });
    const info = await brains.harness();
    expect(info.items.map((item) => [item.name, item.source])).toEqual([["offerte-check", "repo"], ["brein-mensen", "bundled"], ["klantmail", "personal"]]);
    expect(info.repo).toMatchObject({ remote: "git@gitlab.com:team/skills.git", version: "2.1.0", status: { state: "synced", mode: "read_only" } });
    const linked = await brains.linkTeamRepo("git@gitlab.com:team/skills.git");
    expect(linked).toMatchObject({ version: "2.1.0", status: { state: "needs_trust", pendingTrust: [{ path: "agents/verkoop.md", kind: "agent" }] } });
    expect(calls.at(-1)?.options).toMatchObject({ method: "PUT", body: { url: "git@gitlab.com:team/skills.git" }, host: true, timeoutMs: 180_000 });
    await brains.unlinkTeamRepo();
    expect(calls.at(-1)?.options).toMatchObject({ method: "DELETE", host: true });
  });

  it("without a team repository the harness says null", async () => {
    const { brains } = client({ "/bonzaiwork/harness": { version: "1.2.0", items: [], personal: null, repo: null } });
    expect((await brains.harness()).repo).toBeNull();
    expect((await brains.harness()).previous).toBeNull();
  });

  it("reads the brain from before the agent brain (PR D)", async () => {
    const { brains } = client({ "/bonzaiwork/harness": { version: "1.2.0", items: [], personal: null, previous: { workspaceId: "w-oud", at: 1_700_000_000_000 }, repo: null } });
    expect((await brains.harness()).previous).toEqual({ projectId: "w-oud", at: 1_700_000_000_000 });
  });

  it("uit het project halen posts the copies to the host", async () => {
    const { brains, calls } = client({ "/bonzaiwork/brains/w1/harness/remove": { changed: [".opencode/commands/onthoud.md"], status: { state: "synced", outdated: [] } } });
    expect(await brains.harnessRemove("w1", [{ kind: "command", name: "onthoud" }])).toMatchObject({ state: "synced", outdated: [] });
    expect(calls.at(-1)?.options).toMatchObject({ method: "POST", body: { items: [{ kind: "command", name: "onthoud" }] }, host: true, timeoutMs: 120_000 });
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
      enabled: true, killed: false, available: true, personal: true, coveredUntil: Date.parse("2026-12-07T02:10:00.000Z"),
      routine: { id: "rtn_1", paused: false, model: "gpt-6-luna", nextRunAt: 1_800_000_000_000 },
    });
    await brains.setDreaming(true);
    expect(calls.at(-1)?.options).toMatchObject({ method: "PUT", body: { enabled: true }, host: true });
  });

  it("an older server without the switch: not available, never on", async () => {
    const { brains } = client({ "/bonzaiwork/brains/dreaming": new BackendError("not_found", "x", 404) });
    expect(await brains.dreaming()).toEqual({ enabled: false, killed: false, available: false, personal: null, coveredUntil: null, routine: null });
  });

  it("a paused routine reads as paused", async () => {
    const { brains } = client({ "/bonzaiwork/brains/dreaming": { enabled: true, routine: { id: "rtn_1", state: "inactive", model: null, nextRunAt: null } } });
    expect((await brains.dreaming()).routine).toEqual({ id: "rtn_1", paused: true, model: null, nextRunAt: null });
  });
});
