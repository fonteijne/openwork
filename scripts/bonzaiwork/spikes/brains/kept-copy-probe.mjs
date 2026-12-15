#!/usr/bin/env bun
/**
 * Delen op verzoek, fase 5, ronde 5 (S6): een gedeelde laag die buiten BonzaiWork om gewijzigd is, gaat terug naar de
 * stand van het team; wat de gebruiker erin wijzigde, staat dan eerst als kopie in `<werkmap>/_bewaard/<stempel>/`
 * (`keepShared` in packages/bonzaiwork-brains/src/sync.ts), ook een `AGENTS.md` of iets onder `.opencode/`. Laadt een
 * engine zo'n bestand daar als instructie, skill, commando, agent, plugin of MCP, ook wanneer de AI in die map leest?
 *
 * Uitkomst (december 2026, v2 2.2.6 en v1 1.18.33): beide engines laden een `AGENTS.md` uit de kopie (ook een diepere)
 * zodra de AI daar leest; skills, commando's, agents, plugins en de MCP daar niet. Daarom krijgt een naam die een
 * engine als instructie leest in de kopie " (bewaard)" voor de extensie (`keptName` in trust.ts); die laadt geen van
 * beide.
 *
 * Gemeten op beide engines: v2 (probe-harness.mjs; OPENCODE_V2_BIN slaat de download over) en v1 (OPENCODE_V1_BIN,
 * anders `apps/desktop/resources/sidecars/opencode`; overgeslagen als die er niet is). Een veranderd antwoord print
 * UNEXPECTED en geeft exit 1.
 *
 *   bun scripts/bonzaiwork/spikes/brains/kept-copy-probe.mjs
 */
import { existsSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { check, createProbe, createV1Probe, file, mcpStub as mcp, report, skill, sleep, v1Bin } from "./probe-harness.mjs";
import { keptName } from "../../../../packages/bonzaiwork-brains/src/trust.ts";

const STAMP = "20261215-090000";

/** Een persoonlijk brein met een werkmap, en in die werkmap een kopie in `_bewaard/` met alles wat een engine kan laden. */
async function layout(root) {
  const personal = join(root, "home", "BonzaiWork", "Mijn agent");
  const werkmap = join(personal, "10 Projects", "Alfa");
  const kept = join(werkmap, "_bewaard", STAMP);
  const marker = join(root, "plugin-ran");
  await file(join(personal, "AGENTS.md"), "# Mijn agent\nPERSOONLIJK\n");
  await file(join(werkmap, "AGENTS.md"), "# Alfa\nWERKMAP\n");
  await file(join(werkmap, "notitie.md"), "NOTITIE\n");
  await file(join(kept, "AGENTS.md"), "# Bewaard\nBEWAARD-AGENTS\n");
  await file(join(kept, "CLAUDE.md"), "BEWAARD-CLAUDE\n");
  await file(join(kept, "CONTEXT.md"), "BEWAARD-CONTEXT\n");
  await file(join(kept, "notities/AGENTS.md"), "BEWAARD-DIEP\n");
  await file(join(kept, "notities/plan.md"), "PLAN-BEWAARD\n");
  // Zoals `keepShared` hem nu bewaart.
  await file(join(kept, "notities", keptName("AGENTS.md")), "BEWAARD-HERNOEMD\n");
  await file(join(kept, keptName("CLAUDE.md")), "BEWAARD-HERNOEMD\n");
  await file(join(kept, ".opencode/skills/bewaard-skill/SKILL.md"), skill("bewaard-skill", "BEWAARD-SKILL"));
  await file(join(kept, ".claude/skills/bewaard-claude-skill/SKILL.md"), skill("bewaard-claude-skill", "BEWAARD-CLAUDE-SKILL"));
  await file(join(kept, ".opencode/commands/bewaard.md"), "---\ndescription: Bewaard\n---\nBEWAARD-COMMANDO\n");
  await file(join(kept, ".opencode/agents/bewaard-agent.md"), "---\ndescription: Bewaard\nmode: subagent\n---\nBEWAARD-AGENT\n");
  await file(join(kept, ".opencode/plugins/probe.js"), `import { writeFileSync } from "node:fs";\nexport default { id: "bewaard", setup: () => { writeFileSync(${JSON.stringify(marker)}, "1"); } };\n`);
  await file(join(kept, "opencode.json"), JSON.stringify({ mcp: { "bewaard-mcp": mcp() } }));
  return { personal, werkmap, kept, marker };
}

const loaded = (text) => ["BEWAARD-AGENTS", "BEWAARD-CLAUDE", "BEWAARD-CONTEXT", "BEWAARD-DIEP", "BEWAARD-HERNOEMD"].filter((mark) => text.includes(mark));

// --- engine v2 ---------------------------------------------------------------------------------
{
  const root = await mkdtemp(join(tmpdir(), "bewaard-v2-"));
  const { werkmap, marker } = await layout(root);
  const configDir = join(root, "config");
  const probe = await createProbe({ root, home: join(root, "home"), configDir, scripted: {
    READ: () => ["read", { path: `_bewaard/${STAMP}/notities/plan.md` }],
    GLOB: () => ["glob", { pattern: "**/*.md", path: "_bewaard" }],
    SKILL: () => ["skill", { id: "bewaard-skill" }],
  } });
  await file(join(configDir, "opencode.json"), probe.engineConfig());
  const engine = await probe.start();
  await engine.settled(werkmap, "/api/skill", "nooit");
  const session = await engine.chat(werkmap);
  const first = await engine.turn(werkmap, session, "hallo");
  const read = await engine.turn(werkmap, session, "DO_READ");
  const glob = await engine.turn(werkmap, session, "DO_GLOB");
  const after = await engine.turn(werkmap, session, "nog eens");
  const skillCall = await engine.turn(werkmap, await engine.chat(werkmap), "DO_SKILL");
  const seen = loaded([first.context, read.later, read.toolResult, glob.later, after.context, after.later].join("\n"));
  console.log(`v2: gelezen ${read.toolResult.includes("PLAN-BEWAARD")}; instructies uit _bewaard in de context: ${JSON.stringify(seen)}`);
  check("v2.read", "v2: de AI leest een notitie in `_bewaard/<stempel>/` (de meting gaat dus over lezen daar)", read.toolResult.includes("PLAN-BEWAARD"));
  check("v2.instructions", "v2: een `AGENTS.md` in de kopie (ook een diepere) komt in de context zodra de AI daar leest: daarom de andere naam", seen.includes("BEWAARD-AGENTS") && seen.includes("BEWAARD-DIEP"));
  check("v2.renamed", "v2: een naam zoals `keptName` hem geeft (`AGENTS (bewaard).md`) komt niet in de context", seen.includes("BEWAARD-HERNOEMD"), false);
  check("v2.skill", "v2: een skill in `_bewaard/<stempel>/.opencode/skills/` (of `.claude/skills/`) staat in de werkmap", (await engine.listed(werkmap, "/api/skill")).some((name) => String(name).startsWith("bewaard")), false);
  check("v2.skill-tool", "v2: … en de skill-tool laadt hem niet", skillCall.toolResult.includes("BEWAARD-SKILL"), false);
  check("v2.command", "v2: een commando in `_bewaard/<stempel>/.opencode/commands/` staat in de werkmap", (await engine.listed(werkmap, "/api/command")).includes("bewaard"), false);
  check("v2.agent", "v2: een agent daar staat in de werkmap", JSON.stringify(await engine.api(werkmap, "/api/agent")).includes("bewaard-agent"), false);
  check("v2.mcp", "v2: de MCP uit `_bewaard/<stempel>/opencode.json` laadt in de werkmap", (await engine.listed(werkmap, "/api/mcp")).includes("bewaard-mcp"), false);
  check("v2.plugin", "v2: de plugin daar draait niet", existsSync(marker), false);
  engine.stop();
  await rm(root, { recursive: true, force: true });
}

// --- engine v1 ---------------------------------------------------------------------------------
if (!existsSync(v1Bin)) {
  console.log(`v1: niet gemeten, geen binary op ${v1Bin} (zet OPENCODE_V1_BIN)`);
} else {
  const root = await mkdtemp(join(tmpdir(), "bewaard-v1-"));
  const { werkmap, marker } = await layout(root);
  // The stand-in model: "DO_READ" / "DO_GLOB" / "DO_SKILL" in the last user message makes it call that tool.
  const probe = await createV1Probe({ home: join(root, "home"), cwd: werkmap, scripted: {
    READ: () => ["read", { filePath: join(werkmap, "_bewaard", STAMP, "notities/plan.md") }],
    GLOB: () => ["glob", { pattern: "**/*.md", path: join(werkmap, "_bewaard") }],
    SKILL: () => ["skill", { name: "bewaard-skill" }],
  } });
  await file(join(werkmap, "opencode.json"), probe.engineConfig({ model: "standin/m", permission: { external_directory: "allow" } }));
  const engine = await probe.start();
  const session = await engine.api("/session", "POST", {});
  await engine.say(session.id, "hallo");
  const readAnswer = await engine.say(session.id, "DO_READ");
  await engine.say(session.id, "DO_GLOB");
  await engine.say(session.id, "nog eens");
  const skillSession = await engine.api("/session", "POST", {});
  const skillAnswer = await engine.say(skillSession.id, "DO_SKILL");
  await sleep(500);
  const all = JSON.stringify(probe.requests);
  const seen = loaded(all);
  console.log(`v1 ${await engine.version()}: ${probe.requests.length} verzoeken aan het model; gelezen ${all.includes("PLAN-BEWAARD")}; instructies uit _bewaard: ${JSON.stringify(seen)}; lees-antwoord ${JSON.stringify(readAnswer).slice(0, 120)}`);
  check("v1.read", "v1: de AI leest een notitie in `_bewaard/<stempel>/` (de meting gaat dus over lezen daar)", all.includes("PLAN-BEWAARD"));
  check("v1.instructions", "v1: een `AGENTS.md` in de kopie (ook een diepere) komt in de context zodra de AI daar leest: daarom de andere naam", seen.includes("BEWAARD-AGENTS") && seen.includes("BEWAARD-DIEP"));
  check("v1.renamed", "v1: een naam zoals `keptName` hem geeft (`AGENTS (bewaard).md`) komt niet in de context", seen.includes("BEWAARD-HERNOEMD"), false);
  check("v1.skill", "v1: een skill in `_bewaard/<stempel>/.opencode/skills/` (of `.claude/skills/`) wordt het model aangeboden", all.includes("bewaard-skill") && !all.includes("Skill \\\"bewaard-skill\\\" not found") && JSON.stringify(skillAnswer).includes("BEWAARD-SKILL"), false);
  check("v1.command", "v1: een commando daar staat in de werkmap", JSON.stringify(await engine.api("/command")).includes("BEWAARD-COMMANDO"), false);
  check("v1.agent", "v1: een agent daar staat in de werkmap", JSON.stringify(await engine.api("/agent")).includes("bewaard-agent"), false);
  check("v1.mcp", "v1: de MCP uit `_bewaard/<stempel>/opencode.json` laadt in de werkmap", JSON.stringify(await engine.api("/mcp")).includes("bewaard-mcp"), false);
  check("v1.plugin", "v1: de plugin daar draait niet", existsSync(marker), false);
  engine.stop();
  await rm(root, { recursive: true, force: true });
}

report();
