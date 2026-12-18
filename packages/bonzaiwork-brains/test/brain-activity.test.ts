import { expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { PROJECTS_FOLDER } from "@bonzaiwork/policy";

import { containingBrain, createBrainActivity, folderContains } from "../src/brain-activity.ts";

test("welk brein bevat een workspace: zichzelf, anders het dichtstbijzijnde erboven, anders geen", () => {
  const brains = [{ id: "mijn", path: "/home/anna/Mijn agent" }, { id: "sales", path: "/home/anna/Mijn agent/10 Projects/Sales" }];
  const at = (id: string, path: string) => containingBrain({ id, path }, brains, "linux");
  expect(at("mijn", "/home/anna/Mijn agent")).toBe("mijn");
  expect(at("alfa", "/home/anna/Mijn agent/10 Projects/Alfa")).toBe("mijn");
  expect(at("werk", "/home/anna/Mijn agent/10 Projects/Sales/werk/")).toBe("sales");
  // A sibling whose name starts with the brain's is not in it.
  expect(at("kopie", "/home/anna/Mijn agent kopie")).toBe(null);
  expect(at("los", "/home/anna/Los")).toBe(null);
  expect(folderContains("/home/anna/Mijn agent", "/home/anna/Mijn agent/../Los", "linux")).toBe(false);
});

test("op Windows telt geen hoofdletter en geen soort schuine streep", () => {
  const brains = [{ id: "mijn", path: "C:\\Users\\anna\\Mijn agent" }];
  expect(containingBrain({ id: "alfa", path: "c:/users/Anna/mijn agent/10 Projects/Alfa" }, brains, "win32")).toBe("mijn");
  expect(containingBrain({ id: "kopie", path: "C:\\Users\\anna\\Mijn agent kopie" }, brains, "win32")).toBe(null);
  expect(containingBrain({ id: "ander", path: "D:\\Users\\anna\\Mijn agent\\Alfa" }, brains, "win32")).toBe(null);
});

test("echte paden: een werkmap via een link naar de map van het brein hoort bij dat brein", async () => {
  const root = await mkdtemp(join(tmpdir(), "brain-activity-"));
  try {
    const brain = join(root, "Mijn agent");
    await mkdir(join(brain, PROJECTS_FOLDER, "Alfa"), { recursive: true });
    await symlink(join(brain, PROJECTS_FOLDER, "Alfa"), join(root, "Alfa-link"));
    const workspaces = [{ id: "mijn", path: brain }, { id: "alfa", path: join(root, "Alfa-link") }];
    const activity = createBrainActivity({
      host: () => ({ workspaces: () => workspaces, runningSessions: async () => [] }),
      brains: () => [{ id: "mijn", path: brain }],
      platform: "linux", quietMs: 10, announcedGraceMs: 10, quiet: async () => {},
    });
    expect(activity.brainOf("alfa")).toBe("mijn");
    expect(activity.brainOf("onbekend")).toBe(null);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * A host as the server is: `runningSessions` answers from one engine request, shared by the questions
 * that come while it is under way (downstream-hooks.ts), and filters it per workspace. `engine` is
 * what the engine says runs, per session the workspace of its home, or "*" for one whose home it
 * cannot read (it then counts in every workspace).
 */
function engineHost(workspaces: Array<{ id: string; path: string }>) {
  const engine = new Map<string, string>();
  let requests = 0;
  let pending: Promise<Map<string, string>> | null = null;
  const active = () => {
    pending ??= (async () => {
      requests += 1;
      await wait(5);
      return new Map(engine);
    })().finally(() => { pending = null; });
    return pending;
  };
  return {
    engine,
    requests: () => requests,
    host: {
      workspaces: () => workspaces,
      runningSessions: async (workspaceId: string) => [...(await active()).entries()]
        .filter(([, home]) => home === "*" || home === workspaceId).map(([id]) => id),
    },
  };
}

// A folder that is not there, and not under /home: macOS mounts that on demand, and every look for a folder that is
// not there (`realpathSync`) then takes some 10 ms, so the timers of these tests run late (G123).
const brainFolder = join(tmpdir(), "bonzaiwork-geen-brein", "Mijn agent");

function brainWithFolders(count: number) {
  const workspaces = [{ id: "mijn", path: brainFolder }, ...Array.from({ length: count }, (_, index) => ({ id: `werkmap_${index}`, path: `${brainFolder}/10 Projects/Werkmap ${index}` }))];
  const fake = engineHost(workspaces);
  const turns: Array<{ chatId: string; sessions: string[] }> = [];
  const activity = createBrainActivity({
    host: () => fake.host,
    brains: () => [{ id: "mijn", path: brainFolder }],
    platform: "linux", quietMs: 20, announcedGraceMs: 10,
    quiet: async (turn) => { turns.push({ chatId: turn.chatId, sessions: [...turn.sessions] }); },
  });
  return { fake, turns, activity };
}

async function until(done: () => boolean, ms = 2_000): Promise<void> {
  for (const end = Date.now() + ms; !done() && Date.now() < end;) await wait(5);
}

test("een spook dat nog als lopend telt: na de stilte kijkt het brein later opnieuw, en legt de beurt vast onder zijn eigen chat", async () => {
  const { fake, turns, activity } = brainWithFolders(2);
  try {
    // A chat whose home the server cannot read: it sends no events, and counts in every workspace.
    fake.engine.set("ses_spook", "*");
    activity.onActivity({ workspaceId: "werkmap_1", sessionId: "ses_alfa", state: "running" });
    activity.onActivity({ workspaceId: "werkmap_1", sessionId: "ses_alfa", state: "idle", outcome: "succeeded" });
    await wait(100);
    expect(turns).toEqual([]);
    expect(activity.quietPending()).toBe(true);
    // The ghost goes, without any event: the turn is recorded all the same, under the chat that ran.
    fake.engine.delete("ses_spook");
    await until(() => turns.length > 0);
    expect(turns).toEqual([{ chatId: "ses_alfa", sessions: ["ses_alfa"] }]);
    expect(activity.quietPending()).toBe(false);
  } finally {
    activity.stop();
  }
});

test("een chat die echt lang loopt houdt het brein bezig zonder vastlegging, en het brein vraagt de engine daarbij zelden", async () => {
  const { fake, turns, activity } = brainWithFolders(2);
  try {
    // A long turn in a werkmap that the events missed; another chat in the brain finished.
    fake.engine.set("ses_lang", "werkmap_0");
    activity.onActivity({ workspaceId: "mijn", sessionId: "ses_kort", state: "running" });
    activity.onActivity({ workspaceId: "mijn", sessionId: "ses_kort", state: "idle", outcome: "succeeded" });
    await wait(400);
    expect(turns).toEqual([]);
    // First look after 20 ms, then every 80 ms (four quiet periods): one engine request each, not a spin.
    expect(fake.requests()).toBeGreaterThan(2);
    expect(fake.requests()).toBeLessThanOrEqual(6);
    fake.engine.delete("ses_lang");
    await until(() => turns.length > 0);
    expect(turns).toEqual([{ chatId: "ses_kort", sessions: ["ses_kort"] }]);
  } finally {
    activity.stop();
  }
});

test("een chat die start terwijl het brein de engine vraagt of het stil is, wacht op zijn eigen stilte", async () => {
  const workspaces = [{ id: "mijn", path: brainFolder }, { id: "alfa", path: `${brainFolder}/10 Projects/Alfa` }];
  // The engine answers only when the test lets it: the order is the test's, not the clock's.
  const questions: Array<() => void> = [];
  const turns: Array<{ chatId: string; sessions: string[] }> = [];
  const activity = createBrainActivity({
    host: () => ({ workspaces: () => workspaces, runningSessions: () => new Promise<string[]>((resolve) => questions.push(() => resolve([]))) }),
    brains: () => [{ id: "mijn", path: brainFolder }],
    platform: "linux", quietMs: 5, announcedGraceMs: 10,
    quiet: async (turn) => { turns.push({ chatId: turn.chatId, sessions: [...turn.sessions] }); },
  });
  try {
    activity.onActivity({ workspaceId: "mijn", sessionId: "ses_a", state: "running" });
    activity.onActivity({ workspaceId: "mijn", sessionId: "ses_a", state: "idle", outcome: "succeeded" });
    await until(() => questions.length > 0);
    // Chat B starts in a werkmap while the brain waits for the engine's answer about A's quiet moment.
    activity.onActivity({ workspaceId: "alfa", sessionId: "ses_b", state: "running" });
    for (const answer of questions.splice(0)) answer();
    await wait(30);
    expect(turns).toEqual([]);
    // B's own quiet moment records both, under B: the chat that went quiet last.
    activity.onActivity({ workspaceId: "alfa", sessionId: "ses_b", state: "idle", outcome: "succeeded" });
    await until(() => questions.length > 0);
    for (const answer of questions.splice(0)) answer();
    await until(() => turns.length > 0);
    expect(turns).toEqual([{ chatId: "ses_b", sessions: ["ses_a", "ses_b"] }]);
  } finally {
    activity.stop();
  }
});

test("een werkmap die net in een brein onder een koppeling is gemaakt, hoort meteen bij dat brein", async () => {
  const root = await mkdtemp(join(tmpdir(), "brain-activity-"));
  try {
    // The brain is reached through a link (macOS /var → /private/var, a synced folder).
    await mkdir(join(root, "echt", "Mijn agent"), { recursive: true });
    await symlink(join(root, "echt"), join(root, "koppeling"));
    const brain = join(root, "koppeling", "Mijn agent");
    const workspaces = [{ id: "mijn", path: brain }];
    const activity = createBrainActivity({
      host: () => ({ workspaces: () => workspaces, runningSessions: async () => [] }),
      brains: () => [{ id: "mijn", path: brain }],
      platform: "linux", quietMs: 10, announcedGraceMs: 10, quiet: async () => {},
    });
    activity.refresh();
    // A project made after the last refresh, its first turn before the next one.
    await mkdir(join(brain, PROJECTS_FOLDER, "Nieuw"), { recursive: true });
    workspaces.push({ id: "nieuw", path: join(brain, PROJECTS_FOLDER, "Nieuw") });
    expect(activity.brainOf("nieuw")).toBe("mijn");
    expect(activity.brainOf("onbekend")).toBe(null);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("één stilte bij een brein met tien werkmappen kost één verzoek aan de engine", async () => {
  const { fake, turns, activity } = brainWithFolders(10);
  try {
    activity.onActivity({ workspaceId: "werkmap_4", sessionId: "ses_alfa", state: "running" });
    activity.onActivity({ workspaceId: "werkmap_4", sessionId: "ses_alfa", state: "idle", outcome: "succeeded" });
    await until(() => turns.length > 0);
    expect(turns).toEqual([{ chatId: "ses_alfa", sessions: ["ses_alfa"] }]);
    expect(fake.requests()).toBe(1);
    // The same for the question a pull, a refresh and the periodic fetch ask.
    expect(await activity.engineRunning("mijn")).toEqual([]);
    expect(fake.requests()).toBe(2);
  } finally {
    activity.stop();
  }
});
