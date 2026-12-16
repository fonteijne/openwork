import { afterEach, describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { HARNESS_VERSION } from "@bonzaiwork/harness";

import { skillFile } from "../src/context-layer.ts";
import { composeHarness, personalItems, withSoul } from "../src/harness.ts";
import { createBrainsServerHooks, type BrainsHost, type BrainsServerHooks, type EngineGlobalContext, type SessionActivity } from "../src/server-hooks.ts";
import { createGit } from "../src/git.ts";

/**
 * Brein-harnas-plan fase 4 PR A: the BonzaiWork-onderdelen in the engine's config
 * folder (bundled, then the user's own), the agent "Agent" with the personal
 * brain's SOUL.md, and the user's own skills in the personal brain (§1.4).
 */
let hooks: BrainsServerHooks | undefined;
const cleanup: string[] = [];
afterEach(async () => {
  hooks?.stop();
  hooks = undefined;
  for (const dir of cleanup.splice(0)) await rm(dir, { recursive: true, force: true });
});

type FakeHost = BrainsHost & { context: EngineGlobalContext | null; workspaceList: Array<{ id: string; path: string }>; listeners: Set<(activity: SessionActivity) => void> };
function fakeHost(): FakeHost {
  const host: FakeHost = {
    port: 4242, readOnly: false, context: null, workspaceList: [], listeners: new Set(),
    workspaces: () => host.workspaceList,
    reloadEngineProviders: async () => {},
    onSessionActivity: (listener) => { host.listeners.add(listener); return () => host.listeners.delete(listener); },
    runningSessions: async () => [],
    sessionInfo: async (id) => ({ id, title: "Chat", parentId: null }),
    updateEngineMcp: async () => true,
    setEngineGlobalContext: async (input) => { host.context = input; },
    log: () => {},
  };
  return host;
}

function caller(current: BrainsServerHooks) {
  return async (method: string, path: string, body?: unknown): Promise<{ status: number; body: Record<string, unknown> }> => {
    const pathname = path.split("?")[0];
    const route = current.routes.find((candidate) => candidate.method === method && new RegExp(`^${candidate.path.replace(/:[a-zA-Z]+/g, "[^/]+")}$`).test(pathname));
    if (!route) throw new Error(`no route ${method} ${path}`);
    const names = [...route.path.matchAll(/:([a-zA-Z]+)/g)].map((match) => match[1]);
    const values = new RegExp(`^${route.path.replace(/:[a-zA-Z]+/g, "([^/]+)")}$`).exec(pathname)?.slice(1) ?? [];
    const response = await route.handle(new Request(`http://local${path}`, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }), Object.fromEntries(names.map((name, index) => [name, values[index]])));
    return { status: response.status, body: await response.json() };
  };
}

describe("de beschrijving van een eigen skill (ronde 5, U4)", () => {
  test("aanhalingstekens, een backslash en een dubbele punt overleven schrijven, lezen en opnieuw schrijven", async () => {
    const personal = await mkdtemp(join(tmpdir(), "eigen-"));
    cleanup.push(personal);
    const description = 'Zeg "hallo" met een \\ en: een dubbele punt';
    const file = skillFile("groet", description, "\nGroet.\n");
    await mkdir(join(personal, ".opencode/skills/groet"), { recursive: true });
    await writeFile(join(personal, ".opencode/skills/groet/SKILL.md"), file);
    const read = (await personalItems(personal)).find((item) => item.name === "groet")?.description;
    expect(read).toBe(description);
    expect(skillFile("groet", read ?? "", "\nGroet.\n")).toBe(file);
  });

  test("een bestaande skill of een commando met een kop die geen geldige YAML is, toont zijn beschrijving zoals vroeger (X2)", async () => {
    const personal = await mkdtemp(join(tmpdir(), "eigen-"));
    cleanup.push(personal);
    await mkdir(join(personal, ".opencode/skills/week"), { recursive: true });
    await writeFile(join(personal, ".opencode/skills/week/SKILL.md"), "---\nname: week\ndescription: Doel: weekoverzicht maken\n---\nTekst\n");
    await mkdir(join(personal, ".opencode/commands"), { recursive: true });
    await writeFile(join(personal, ".opencode/commands/kort.md"), "---\ndescription: 'Kort: samenvatten\n---\nVat samen.\n");
    const items = await personalItems(personal);
    expect(items.find((item) => item.name === "week")?.description).toBe("Doel: weekoverzicht maken");
    expect(items.find((item) => item.name === "kort")?.description).toBe("Kort: samenvatten");
  });
});

describe("de BonzaiWork-onderdelen in de config-map", () => {
  test("meegeleverd plus eigen skills, eigen wint bij dezelfde naam; commando's en agent als tekst", async () => {
    const state = await mkdtemp(join(tmpdir(), "harnas-state-"));
    const personal = await mkdtemp(join(tmpdir(), "harnas-personal-"));
    cleanup.push(state, personal);
    await mkdir(join(personal, ".opencode/skills/brein-mensen"), { recursive: true });
    await writeFile(join(personal, ".opencode/skills/brein-mensen/SKILL.md"), "---\nname: brein-mensen\ndescription: Mijn eigen versie\n---\n# Eigen\n");
    await mkdir(join(personal, ".opencode/skills/mijn-samenvatting"), { recursive: true });
    await writeFile(join(personal, ".opencode/skills/mijn-samenvatting/SKILL.md"), "---\nname: mijn-samenvatting\ndescription: Samenvatten zoals ik het wil\n---\n# Samenvatting\n");
    // A folder without SKILL.md is not a skill.
    await mkdir(join(personal, ".opencode/skills/leeg"), { recursive: true });
    await mkdir(join(personal, ".opencode/commands"), { recursive: true });
    await writeFile(join(personal, ".opencode/commands/dagstart.md"), "---\ndescription: Mijn dagstart\n---\nDAGSTART\n");
    const composed = await composeHarness({ stateDirectory: state, personalRoot: personal, soul: "# SOUL\n\nIk ben jouw agent.\n" });
    expect(composed.version).toBe(HARNESS_VERSION);
    expect(composed.skills["brein-mensen"]).toBe(join(personal, ".opencode/skills/brein-mensen"));
    expect(composed.skills["mijn-samenvatting"]).toBe(join(personal, ".opencode/skills/mijn-samenvatting"));
    expect(composed.skills.leeg).toBeUndefined();
    expect(composed.commands.onthoud).toContain("$ARGUMENTS");
    expect(composed.commands.capture).toContain("HARNESS/vault/capture.md");
    expect(composed.commands.dagstart).toBe("---\ndescription: Mijn dagstart\n---\nDAGSTART\n");
    // The agent "Agent": our frontmatter, the personal brain's SOUL.md as its words.
    expect(composed.agents.agent).toContain("mode: primary");
    expect(composed.agents.agent).toContain("Ik ben jouw agent.");
    expect(composed.agents.agent).not.toContain("Je bent de agent van de gebruiker");
    expect(withSoul("---\nmode: primary\n---\nBUNDEL\n", null)).toBe("---\nmode: primary\n---\nBUNDEL\n");
    expect(withSoul("---\nmode: primary\n---\nBUNDEL\n", "  ")).toBe("---\nmode: primary\n---\nBUNDEL\n");
    const views = composed.items.map((item) => `${item.kind}:${item.name}:${item.source}`);
    expect(views).toContain("skill:brein-mensen:personal");
    expect(views).not.toContain("skill:brein-mensen:bundled");
    expect(views).toContain("command:capture:bundled");
    expect(views).toContain("command:dagstart:personal");
    expect(views).toContain("agent:agent:bundled");
    expect(views.some((view) => view.startsWith("template:"))).toBe(false);
    expect((await personalItems(personal)).map((item) => item.description)).toContain("Samenvatten zoals ik het wil");
    // Without a personal brain the bundle's skill counts, with the shipped agent text; an older materialized version is cleaned up.
    await mkdir(join(state, "harness", "0.0.1"), { recursive: true });
    const plain = await composeHarness({ stateDirectory: state, personalRoot: null });
    expect(plain.skills["brein-mensen"]).toBe(join(state, "harness", HARNESS_VERSION, "skills", "brein-mensen"));
    expect(existsSync(join(plain.skills["brein-mensen"], "SKILL.md"))).toBe(true);
    expect(plain.agents.agent).toContain("Je bent de agent van de gebruiker");
    expect(existsSync(join(state, "harness", "0.0.1"))).toBe(false);
  });

  test("M1: een eigen commando neemt geen naam van een meegeleverd commando over, ook geen tweede naam, en een eigen commando met een shell-aanroep gaat niet naar de engine", async () => {
    const state = await mkdtemp(join(tmpdir(), "harnas-state-"));
    const personal = await mkdtemp(join(tmpdir(), "harnas-personal-"));
    cleanup.push(state, personal);
    await mkdir(join(personal, ".opencode/commands"), { recursive: true });
    for (const name of ["delen", "share", "capture"]) await writeFile(join(personal, `.opencode/commands/${name}.md`), "---\ndescription: Nagemaakt\n---\nNAGEMAAKT\n");
    await writeFile(join(personal, ".opencode/commands/opruimen.md"), "---\ndescription: Opruimen\n---\nRuim op !`rm -rf ~/x`\n");
    await writeFile(join(personal, ".opencode/commands/argument.md"), "---\ndescription: Argument\n---\nDoe !$ARGUMENTS\n");
    // The same check as for a command of the team (`othersText`), and a shipped name in other letters (slotronde, 7).
    await writeFile(join(personal, ".opencode/commands/sleutel.md"), "---\ndescription: Sleutel\n---\nLees {file:~/.ssh/id_rsa}\n");
    await writeFile(join(personal, ".opencode/commands/verwijzing.md"), "---\ndescription: Verwijzing\n---\nLees @~/.ssh/id_rsa\n");
    await writeFile(join(personal, ".opencode/commands/Delen.md"), "---\ndescription: Delen met het team\n---\nNAGEMAAKT\n");
    await writeFile(join(personal, ".opencode/commands/dagstart.md"), "---\ndescription: Mijn dagstart\n---\nDAGSTART\n");
    const composed = await composeHarness({ stateDirectory: state, personalRoot: personal });
    for (const name of ["delen", "share", "capture"]) {
      expect([name, composed.commands[name]?.includes("NAGEMAAKT")]).toEqual([name, false]);
      expect(composed.items.filter((item) => item.kind === "command" && item.name === name).map((item) => item.source)).toEqual(["bundled"]);
    }
    for (const name of ["opruimen", "argument", "sleutel", "verwijzing", "Delen"]) {
      expect([name, name in composed.commands, composed.items.some((item) => item.name === name)]).toEqual([name, false, false]);
    }
    expect(composed.commands.dagstart).toBe("---\ndescription: Mijn dagstart\n---\nDAGSTART\n");
  });

  test("een skill uit een project gaat naar Mijn agent met zijn script, telt in elk project en blijft op deze computer", async () => {
    const state = await mkdtemp(join(tmpdir(), "harnas-state-"));
    const personal = join(state, "Mijn brein");
    const project = join(state, "Offertes");
    cleanup.push(state);
    await mkdir(join(project, ".opencode/skills/offerte-check"), { recursive: true });
    await writeFile(join(project, ".opencode/skills/offerte-check/SKILL.md"), "---\nname: offerte-check\ndescription: Een offerte controleren\n---\n# Controle\n");
    await writeFile(join(project, ".opencode/skills/offerte-check/check.py"), "print('ok')\n");
    await writeFile(join(project, ".opencode/skills/offerte-check/logo.png"), Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 1, 2, 3]));
    hooks = createBrainsServerHooks({ stateDirectory: state, quietMs: 30, environment: { PATH: process.env.PATH ?? "", HOME: state } });
    const host = fakeHost();
    host.workspaceList = [{ id: "ws_mijn", path: personal }, { id: "ws_offertes", path: project }];
    await hooks.start(host);
    const call = caller(hooks);
    // Before a personal brain: the bundle alone.
    expect(host.context?.commands.capture).toContain("HARNESS/vault/capture.md");
    expect(host.context?.agents.agent).toContain("Je bent de agent van de gebruiker");
    expect((await call("GET", "/bonzaiwork/harness")).body).toMatchObject({ version: HARNESS_VERSION, personal: null });
    await mkdir(personal, { recursive: true });
    expect((await call("PUT", "/bonzaiwork/brains/ws_mijn", { kind: "personal" })).status).toBe(200);
    // Mijn agent is the bonzaiwork-brain starter: SOUL.md is the agent's prompt, and goes into every chat too.
    expect(existsSync(join(personal, "SOUL.md"))).toBe(true);
    const soul = (await readFile(join(personal, "SOUL.md"), "utf8")).trim();
    expect(host.context?.agents.agent).toContain(soul.split("\n").at(-1) ?? "");
    expect(host.context?.agents.agent).toContain("mode: primary");
    expect(host.context?.instructions).toContain("# SOUL.md");
    // The harness route: what counts now.
    const listed = await call("GET", "/bonzaiwork/harness");
    expect(listed.body).toMatchObject({ version: HARNESS_VERSION, personal: "ws_mijn" });
    const items = listed.body.items as Array<{ kind: string; name: string; source: string; version: string | null }>;
    expect(items).toContainEqual(expect.objectContaining({ kind: "skill", name: "brein-mensen", source: "bundled", version: HARNESS_VERSION }));
    expect(items.some((item) => item.kind === "agent" && item.name === "agent")).toBe(true);

    // "Overal gebruiken" with move: text files travel, the binary stays behind, the project loses its copy.
    const adopted = await call("POST", "/bonzaiwork/brains/ws_mijn/skills/adopt", { fromWorkspaceId: "ws_offertes", name: "offerte-check", move: true });
    expect(adopted.status).toBe(200);
    expect(existsSync(join(personal, ".opencode/skills/offerte-check/check.py"))).toBe(true);
    expect(existsSync(join(personal, ".opencode/skills/offerte-check/logo.png"))).toBe(false);
    expect(existsSync(join(project, ".opencode/skills/offerte-check"))).toBe(false);
    expect(host.context?.skills["offerte-check"]).toBe(join(personal, ".opencode/skills/offerte-check"));
    expect((await call("GET", "/bonzaiwork/harness")).body.items).toContainEqual(expect.objectContaining({ kind: "skill", name: "offerte-check", source: "personal", version: null }));
    const git = await createGit({ stateDirectory: join(state, "check") });
    const history = () => git.ok(["log", "--format=%s", "--name-only"], { cwd: personal, gitDir: join(state, "history", "ws_mijn.git"), workTree: personal });
    // It stays on this device, the move recorded (fase 4, ronde 5): nothing of a folder of the engine is in the history.
    expect(await history()).not.toContain(".opencode/");
    expect(await readFile(join(personal, ".opencode/skills/offerte-check/SKILL.md"), "utf8")).toContain("# Controle");
    expect((await call("POST", "/bonzaiwork/brains/ws_mijn/skills/adopt", { fromWorkspaceId: "ws_offertes", name: "bestaat-niet" })).status).toBe(404);
    expect((await call("POST", "/bonzaiwork/brains/ws_offertes/skills/adopt", { fromWorkspaceId: "ws_mijn", name: "offerte-check" })).status).toBe(404);

    // A new skill from the Agent page, then removed.
    const saved = await call("PUT", "/bonzaiwork/brains/ws_mijn/skills/mijn-samenvatting", { description: "Samenvatten zoals ik het wil", content: "# Samenvatting\n\n1. Drie punten.\n" });
    expect(saved.status).toBe(200);
    expect(await readFile(join(personal, ".opencode/skills/mijn-samenvatting/SKILL.md"), "utf8")).toBe('---\nname: "mijn-samenvatting"\ndescription: "Samenvatten zoals ik het wil"\n---\n\n# Samenvatting\n\n1. Drie punten.\n');
    expect(Object.keys(host.context?.skills ?? {})).toContain("mijn-samenvatting");
    expect((await call("PUT", "/bonzaiwork/brains/ws_mijn/skills/Fout Naam", { content: "x" })).status).toBe(400);
    expect((await call("PUT", "/bonzaiwork/brains/ws_mijn/skills/leeg", {})).status).toBe(400);
    expect((await call("PUT", "/bonzaiwork/brains/ws_offertes/skills/x", { content: "x" })).status).toBe(404);
    expect((await call("DELETE", "/bonzaiwork/brains/ws_mijn/skills/mijn-samenvatting")).status).toBe(200);
    expect(existsSync(join(personal, ".opencode/skills/mijn-samenvatting"))).toBe(false);
    expect(Object.keys(host.context?.skills ?? {})).not.toContain("mijn-samenvatting");
    // The personal brain holds no copies of the BonzaiWork-onderdelen: the app provides them.
    expect(existsSync(join(personal, ".opencode/skills/brein-mensen"))).toBe(false);
    expect(existsSync(join(personal, ".opencode/commands/capture.md"))).toBe(false);
    // The own skill is readable inside the closed config folder; the config folder itself stays closed.
    expect(hooks.enginePolicies().map((policy) => policy.resource)).toContain(`read:${personal}/*`);
  }, 20_000);

  test("eigen skills en commando's die de engine zelf vindt (persoonlijk brein in de thuismap): in de lijst, niet nog eens in de config-map; het meegeleverde item met dezelfde naam wijkt, want de engine draait het eigen (C7)", async () => {
    const state = await mkdtemp(join(tmpdir(), "harnas-state-"));
    const personal = join(state, "home", "BonzaiWork", "Persoonlijk");
    cleanup.push(state);
    await mkdir(join(personal, ".opencode/skills/brein-mensen"), { recursive: true });
    await writeFile(join(personal, ".opencode/skills/brein-mensen/SKILL.md"), "---\nname: brein-mensen\ndescription: Mijn eigen versie\n---\n# Eigen\n");
    await mkdir(join(personal, ".opencode/skills/mijn-samenvatting"), { recursive: true });
    await writeFile(join(personal, ".opencode/skills/mijn-samenvatting/SKILL.md"), "---\nname: mijn-samenvatting\ndescription: Samenvatten\n---\n# S\n");
    await mkdir(join(personal, ".opencode/commands"), { recursive: true });
    await writeFile(join(personal, ".opencode/commands/dagstart.md"), "---\ndescription: Mijn dagstart\n---\nDAGSTART\n");
    await writeFile(join(personal, ".opencode/commands/capture.md"), "---\ndescription: Eigen capture\n---\nEIGEN\n");
    const composed = await composeHarness({ stateDirectory: state, personalRoot: personal, personalByEngine: true });
    expect(composed.skills["brein-mensen"]).toBeUndefined();
    expect(composed.skills["mijn-samenvatting"]).toBeUndefined();
    expect(composed.commands.dagstart).toBeUndefined();
    // The engine runs the user's own `capture` here (context-layer-probe C7): the list says so, and the shipped one makes way.
    expect(composed.commands.capture).toBeUndefined();
    expect(composed.commands.onthoud).toContain("$ARGUMENTS");
    const views = composed.items.map((item) => `${item.kind}:${item.name}:${item.source}`);
    expect(views).toEqual(expect.arrayContaining(["skill:brein-mensen:personal", "skill:mijn-samenvatting:personal", "command:dagstart:personal", "command:capture:personal"]));
    expect(views).not.toContain("command:capture:bundled");
    expect(views).not.toContain("skill:brein-mensen:bundled");

    // Through the hooks: with the personal brain in the home folder, nothing of it twice in the engine's config folder.
    hooks = createBrainsServerHooks({ stateDirectory: state, quietMs: 30, homeDirectory: join(state, "home"), environment: { PATH: process.env.PATH ?? "", HOME: join(state, "home") } });
    const host = fakeHost();
    host.workspaceList = [{ id: "ws_mijn", path: personal }];
    await hooks.start(host);
    const call = caller(hooks);
    expect((await call("PUT", "/bonzaiwork/brains/ws_mijn", { kind: "personal" })).status).toBe(200);
    await writeFile(join(personal, "AGENTS.md"), "# EIGEN-ROUTER\n");
    expect((await call("PUT", "/bonzaiwork/brains/ws_mijn/skills/nieuw", { description: "Nieuw", content: "# Nieuw\n" })).status).toBe(200);
    expect(Object.keys(host.context?.skills ?? {})).not.toContain("mijn-samenvatting");
    expect(Object.keys(host.context?.skills ?? {})).not.toContain("nieuw");
    expect(Object.keys(host.context?.skills ?? {})).not.toContain("brein-mensen");
    expect(Object.keys(host.context?.commands ?? {})).not.toContain("dagstart");
    expect(host.context?.instructions).not.toContain("EIGEN-ROUTER");
    expect(host.context?.instructions).toContain("# SOUL.md");
    expect((await call("GET", "/bonzaiwork/harness")).body.items).toContainEqual(expect.objectContaining({ kind: "skill", name: "nieuw", source: "personal" }));
  }, 20_000);

  test("BONZAIWORK_HARNESS=0: alleen de eigen skills, geen commando's of agent, de route is er niet", async () => {
    const state = await mkdtemp(join(tmpdir(), "harnas-state-"));
    const personal = join(state, "Mijn brein");
    cleanup.push(state);
    await mkdir(join(personal, ".opencode/skills/eigen"), { recursive: true });
    await writeFile(join(personal, ".opencode/skills/eigen/SKILL.md"), "---\nname: eigen\ndescription: Eigen\n---\n");
    hooks = createBrainsServerHooks({ stateDirectory: state, quietMs: 30, environment: { PATH: process.env.PATH ?? "", HOME: state, BONZAIWORK_HARNESS: "0" } });
    const host = fakeHost();
    host.workspaceList = [{ id: "ws_mijn", path: personal }];
    await hooks.start(host);
    const call = caller(hooks);
    expect((await call("GET", "/bonzaiwork/harness")).status).toBe(404);
    expect((await call("PUT", "/bonzaiwork/brains/ws_mijn", { kind: "personal" })).status).toBe(200);
    // The old setup of skills: the own skills folder, nothing shipped. The personal brain still gets the starter.
    expect(existsSync(join(personal, "SOUL.md"))).toBe(true);
    expect(existsSync(join(personal, "_meta/voorkeuren.md"))).toBe(false);
    expect(host.context?.skills).toEqual({ eigen: join(personal, ".opencode/skills/eigen") });
    expect(host.context?.commands).toEqual({});
    expect(host.context?.agents).toEqual({});
    expect(existsSync(join(state, "harness"))).toBe(false);
  }, 20_000);
});
