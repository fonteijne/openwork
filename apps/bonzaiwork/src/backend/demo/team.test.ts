// @vitest-environment happy-dom
import { TEAM_ACTION_TITLES } from "@bonzaiwork/policy";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { copy } from "~/copy";

import type { Backend, Todo } from "../types";
import { createDemoBackend } from "./index";

// The demo waits like the real app does; time runs on a ticker so the file takes a fraction of that.
const realInterval = globalThis.setInterval;
const realClear = globalThis.clearInterval;
let ticker: ReturnType<typeof setInterval> | undefined;
beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  ticker = realInterval(() => vi.advanceTimersByTime(100), 1);
});
afterEach(() => {
  if (ticker) realClear(ticker);
  vi.useRealTimers();
  window.history.replaceState({}, "", "/");
});

/** The demo as a page with these switches in its address would make it. */
function demo(search = ""): Backend {
  window.history.replaceState({}, "", `/${search}`);
  return createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false });
}

async function todos(backend: Backend): Promise<Todo[]> {
  const view = await backend.today.view();
  const all = [...view.upcoming.flatMap((row) => (row.kind === "todo" ? [row.todo] : [])), ...(view.start ? [view.start.todo] : [])];
  return all.filter((todo, index) => all.findIndex((other) => other.id === todo.id) === index);
}

const teamTodo = async (backend: Backend) => (await todos(backend)).find((todo) => todo.layer === "shared" && todo.projectId === "p-offertes" && !todo.done);
const ownTodoOf = async (backend: Backend, projectId: string) => (await todos(backend)).find((todo) => todo.layer === "own" && todo.projectId === projectId);

describe("demo: taken zoals de server ze heeft (D1)", () => {
  it("geeft mijn open taken die Komt eraan niet noemt apart mee; met die in Komt eraan zijn het al mijn taken", async () => {
    const backend = demo();
    const view = await backend.today.view();
    const listed = view.upcoming.flatMap((row) => (row.kind === "todo" && row.todo.mine && !row.todo.done ? [row.todo] : []));
    expect(view.unlisted.map((todo) => todo.text)).toContain("Hoofdstuk 3 uitlezen");
    expect(view.unlisted.every((todo) => todo.mine && !todo.done)).toBe(true);
    expect(listed.length + view.unlisted.length).toBe(view.counts.mine);
  });

  it("does not act on old team task ids in personal-only mode, but still checks and reopens local tasks", async () => {
    const oldTeamTask = await teamTodo(demo());
    if (!oldTeamTask) throw new Error("missing team fixture");
    const backend = createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false, teamKnowledge: false, remotePersonalStorage: false });
    const own = await ownTodoOf(backend, "p-offertes");
    if (!own) throw new Error("missing own fixture");
    await expect(backend.today.setDone(oldTeamTask.id, true)).rejects.toMatchObject({ code: "todo_not_found" });
    await expect(backend.today.shareTodoPreview(own.id)).rejects.toMatchObject({ code: "unsupported" });
    await backend.today.setDone(own.id, true);
    expect((await backend.today.view()).done).toContainEqual(expect.objectContaining({ todoId: own.id }));
    await backend.today.setDone(own.id, false);
    expect(await ownTodoOf(backend, "p-offertes")).toMatchObject({ id: own.id, done: false });
  });

  it("zet eigen taken van een project in zijn werkmap in Mijn agent, en die van het team in taken.md van de laag", async () => {
    const backend = demo();
    const own = await ownTodoOf(backend, "p-offertes");
    expect(own).toMatchObject({ brainId: "p-mijn-brein", path: "10 Projects/Offertes 2026/taken.md", layer: "own" });
    expect(await teamTodo(backend)).toMatchObject({ brainId: "p-offertes", path: "taken.md", layer: "shared" });
    // A project without a shared layer has only own to-dos.
    expect((await todos(backend)).filter((todo) => todo.projectId === "p-marketing").every((todo) => todo.layer === "own")).toBe(true);
  });

  it("voegt nooit iets toe in de laag: ook in een project met een gedeelde laag komt het in de eigen lijst", async () => {
    const backend = demo();
    const before = await backend.brains.history("p-offertes", "shared");
    const added = await backend.today.addTodo({ text: "Nieuwe taak", projectId: "p-offertes", due: null });
    expect(added).toMatchObject({ layer: "own", projectId: "p-offertes", brainId: "p-mijn-brein", path: "10 Projects/Offertes 2026/taken.md", owner: null });
    expect(await backend.brains.history("p-offertes", "shared")).toEqual(before);
    expect(await backend.today.addTodo({ text: "Voor mezelf", projectId: null, due: null })).toMatchObject({ layer: "own", projectId: null, path: "taken.md" });
    await expect(backend.today.addTodo({ text: "Ergens", projectId: "p-bestaat-niet", due: null })).rejects.toMatchObject({ code: "project_not_found", status: 404 });
  });

  it("zet na het afvinken van een taak van het team een regel in de gedeelde geschiedenis, met de vaste titel en als jij", async () => {
    const backend = demo();
    const todo = await teamTodo(backend);
    if (!todo) throw new Error("no team to-do");
    await backend.today.setDone(todo.id, true);
    const [top] = await backend.brains.history("p-offertes", "shared");
    expect(top).toMatchObject({ title: TEAM_ACTION_TITLES.todo_done, files: ["taken.md"], mine: true });
    expect(top?.title).not.toContain(todo.text);
    await backend.today.setDone(todo.id, false);
    expect((await backend.brains.history("p-offertes", "shared"))[0]).toMatchObject({ title: TEAM_ACTION_TITLES.todo_open, mine: true });
  });

  it("deelt een eigen taak: hij gaat naar de lijst van het team, weg uit de eigen, met een regel in de gedeelde geschiedenis", async () => {
    const backend = demo();
    const own = await ownTodoOf(backend, "p-offertes");
    if (!own) throw new Error("no own to-do");
    const { line, version } = await backend.today.shareTodoPreview(own.id);
    expect(line).toBe(`- [ ] ${own.text} @ik 📅 ${own.due}`);
    const shared = await backend.today.shareTodo(own.id, version);
    expect(shared).toMatchObject({ layer: "shared", projectId: "p-offertes", brainId: "p-offertes", path: "taken.md", text: own.text });
    expect(shared.id).not.toBe(own.id);
    expect((await todos(backend)).some((todo) => todo.id === own.id)).toBe(false);
    expect((await backend.brains.history("p-offertes", "shared"))[0]).toMatchObject({ title: TEAM_ACTION_TITLES.todo_shared, mine: true });
  });

  it("maakt de regel zoals de server: een eigenaar en het soort datum van de taak blijven (review van App 2, rij 7)", async () => {
    const backend = demo();
    const waiting = await backend.today.addTodo({ text: "Antwoord afwachten @collega ⏳ 2026-12-20", projectId: "p-offertes", due: null });
    expect(waiting).toMatchObject({ owner: "collega", due: "2026-12-20", dueKind: "waiting" });
    expect((await backend.today.shareTodoPreview(waiting.id)).line).toBe("- [ ] Antwoord afwachten @collega ⏳ 2026-12-20");
    const undated = await backend.today.addTodo({ text: "Notities ordenen", projectId: "p-offertes", due: null });
    expect((await backend.today.shareTodoPreview(undated.id)).line).toBe("- [ ] Notities ordenen @ik");
  });

  it("deelt alleen een eigen taak van een project met een gedeelde laag", async () => {
    const backend = demo();
    const team = await teamTodo(backend);
    const withoutLayer = await ownTodoOf(backend, "p-marketing");
    const ofAgent = (await todos(backend)).find((todo) => todo.projectId === null);
    if (!team || !withoutLayer || !ofAgent) throw new Error("seed changed");
    await expect(backend.today.shareTodoPreview(team.id)).rejects.toMatchObject({ code: "not_own" });
    await expect(backend.today.shareTodoPreview(withoutLayer.id)).rejects.toMatchObject({ code: "no_layer" });
    await expect(backend.today.shareTodoPreview(ofAgent.id)).rejects.toMatchObject({ code: "no_project" });
    await expect(backend.today.shareTodo(team.id, "v")).rejects.toMatchObject({ code: "not_own" });
  });

  it("deelt alleen de regel die de bevestiging toonde: een andere versie geeft todo_changed en verandert niets", async () => {
    const backend = demo();
    const own = await ownTodoOf(backend, "p-offertes");
    if (!own) throw new Error("no own to-do");
    const { version } = await backend.today.shareTodoPreview(own.id);
    await expect(backend.today.shareTodo(own.id, `${version}-oud`)).rejects.toMatchObject({ code: "todo_changed", status: 409 });
    expect((await ownTodoOf(backend, "p-offertes"))?.id).toBe(own.id);
  });

  it("deelt geen afgevinkte taak", async () => {
    const backend = demo();
    const own = await ownTodoOf(backend, "p-offertes");
    if (!own) throw new Error("no own to-do");
    await backend.today.setDone(own.id, true);
    await expect(backend.today.shareTodoPreview(own.id)).rejects.toMatchObject({ code: "not_open", status: 409, message: copy.team.errors.not_open });
  });

  it("weigert een regel die te lang is al in de voorvertoning", async () => {
    const backend = demo();
    const added = await backend.today.addTodo({ text: "Lang ".repeat(120), projectId: "p-offertes", due: null });
    await expect(backend.today.shareTodoPreview(added.id)).rejects.toMatchObject({ code: "refused_too_long", status: 409 });
  });

  it.each([
    ["veranderd", "todo_changed", 409],
    ["offline", "offline", 503],
    ["geen-auteur", "author_missing", 409],
    ["geen-laag", "no_layer", 409],
  ])("?taak=%s laat afvinken en delen mislukken met %s, en verandert niets", async (value, code, status) => {
    const backend = demo(`?taak=${value}`);
    const team = await teamTodo(backend);
    const own = await ownTodoOf(backend, "p-offertes");
    if (!team || !own) throw new Error("seed changed");
    const before = await backend.brains.history("p-offertes", "shared");
    await expect(backend.today.setDone(team.id, true)).rejects.toMatchObject({ code, status, message: code === "author_missing" ? copy.errors.server.author_missing : copy.team.errors[code as keyof typeof copy.team.errors] });
    // These switches fail the share itself, after a preview that showed the line.
    await expect(backend.today.shareTodo(own.id, (await backend.today.shareTodoPreview(own.id)).version)).rejects.toMatchObject({ code, status });
    expect((await teamTodo(backend))?.id).toBe(team.id);
    expect((await ownTodoOf(backend, "p-offertes"))?.id).toBe(own.id);
    expect(await backend.brains.history("p-offertes", "shared")).toEqual(before);
  });

  it("?taak=geweigerd weigert afvinken, en het delen al in de voorvertoning, zoals de server (G94)", async () => {
    const backend = demo("?taak=geweigerd");
    const team = await teamTodo(backend);
    const own = await ownTodoOf(backend, "p-offertes");
    if (!team || !own) throw new Error("seed changed");
    const before = await backend.brains.history("p-offertes", "shared");
    await expect(backend.today.setDone(team.id, true)).rejects.toMatchObject({ code: "refused_secret", status: 409, message: copy.team.errors.refused_secret });
    await expect(backend.today.shareTodoPreview(own.id)).rejects.toMatchObject({ code: "refused_secret", status: 409 });
    expect((await ownTodoOf(backend, "p-offertes"))?.id).toBe(own.id);
    expect(await backend.brains.history("p-offertes", "shared")).toEqual(before);
  });
});

describe("demo: de twee geschiedenissen en terugzetten (H1, H3)", () => {
  it("geeft een project zijn eigen geschiedenis: alleen wat zijn werkmap raakte, met alleen die bestanden", async () => {
    const backend = demo();
    const own = await backend.brains.history("p-service", "own");
    expect(own.length).toBeGreaterThan(0);
    for (const entry of own) expect(entry.files.every((file) => file.startsWith("10 Projects/Klantenservice/"))).toBe(true);
    expect((await backend.brains.history("p-offertes", "own")).map((entry) => entry.files)).toEqual([["10 Projects/Offertes 2026/prijslijst-2027.md"]]);
  });

  it("heeft zonder gedeelde laag alleen de eigen geschiedenis", async () => {
    const backend = demo();
    expect(await backend.brains.history("p-website", "own")).toEqual([]);
    await expect(backend.brains.history("p-website", "shared")).rejects.toMatchObject({ code: "not_shared", status: 409 });
  });

  it("volgt de indeling van nu: geen paden onder knowledge/", async () => {
    const backend = demo();
    for (const [projectId, layer] of [["p-offertes", "shared"], ["p-service", "shared"], ["p-mijn-brein", undefined]] as const) {
      for (const entry of await backend.brains.history(projectId, layer)) expect(entry.files.some((file) => file.startsWith("knowledge/"))).toBe(false);
    }
  });

  it("zet een notitie van het team terug met één regel in de gedeelde geschiedenis, als jij", async () => {
    const backend = demo();
    const history = await backend.brains.history("p-offertes", "shared");
    const target = history.find((entry) => entry.files.includes("30 Resources/Kortingsbeleid.md"));
    if (!target || !history[0]) throw new Error("seed changed");
    const { commit } = await backend.brains.restoreShared("p-offertes", { commit: target.commit, path: "30 Resources/Kortingsbeleid.md", seen: history[0].commit });
    expect((await backend.brains.history("p-offertes", "shared"))[0]).toMatchObject({ commit, title: TEAM_ACTION_TITLES.note_restored, files: ["30 Resources/Kortingsbeleid.md"], mine: true });
  });

  it("weigert als er na wat je zag iets bij die notitie kwam (A3)", async () => {
    const backend = demo();
    const history = await backend.brains.history("p-offertes", "shared");
    const target = history.find((entry) => entry.files.includes("30 Resources/Kortingsbeleid.md"));
    const older = history.at(-1);
    if (!target || !older) throw new Error("seed changed");
    // The user saw an older top: the change to Kortingsbeleid came after it.
    await expect(backend.brains.restoreShared("p-offertes", { commit: target.commit, path: "30 Resources/Kortingsbeleid.md", seen: older.commit })).rejects.toMatchObject({ code: "note_changed" });
    await expect(backend.brains.restoreShared("p-offertes", { commit: "bestaat-niet", path: "30 Resources/Kortingsbeleid.md", seen: history[0]?.commit ?? "" })).rejects.toMatchObject({ code: "commit_not_found", status: 404 });
  });

  it("weigert een wijziging terug te zetten die de notitie maakte, zoals de server (A36)", async () => {
    const backend = demo();
    const history = await backend.brains.history("p-offertes", "shared");
    const first = history.at(-1);
    if (!first || !history[0]) throw new Error("seed changed");
    await expect(backend.brains.restoreShared("p-offertes", { commit: first.commit, path: "30 Resources/Kortingsbeleid.md", seen: history[0].commit })).rejects.toMatchObject({ code: "would_remove", status: 409 });
  });

  it.each([
    ["veranderd", "note_changed", 409],
    ["offline", "offline", 503],
  ])("?terugzetten=%s laat terugzetten mislukken met %s, en er komt niets bij", async (value, code, status) => {
    const backend = demo(`?terugzetten=${value}`);
    const history = await backend.brains.history("p-offertes", "shared");
    const target = history.find((entry) => entry.files.includes("30 Resources/Kortingsbeleid.md"));
    if (!target || !history[0]) throw new Error("seed changed");
    await expect(backend.brains.restoreShared("p-offertes", { commit: target.commit, path: "30 Resources/Kortingsbeleid.md", seen: history[0].commit })).rejects.toMatchObject({ code, status });
    expect(await backend.brains.history("p-offertes", "shared")).toEqual(history);
  });

  it("geeft created zoals de server: een notitie die het team niet meer had, komt terug als nieuw (K5)", async () => {
    const backend = demo();
    const history = await backend.brains.history("p-offertes", "shared");
    const changed = history.find((entry) => entry.title === "Kortingsbeleid bijgewerkt");
    if (!changed || !history[0]) throw new Error("seed changed");
    await backend.brains.restoreShared("p-offertes", { commit: changed.commit, path: "30 Resources/Kortingsbeleid.md", seen: history[0].commit });
    // Still there at the team: not made again.
    expect((await backend.brains.history("p-offertes", "shared"))[0]?.created).toEqual([]);
  });

  it("zegt niet dat een wijziging een notitie maakte die de demo niet terugschrijft (juistheid K1)", async () => {
    const backend = demo();
    const history = await backend.brains.history("p-offertes", "shared");
    // The team's list lives in Vandaag, not in the layer's files, and the demo keeps no text of it from before.
    const ticked = history.find((entry) => entry.files.includes("taken.md") && entry.kind === "todo_done");
    if (!ticked || !history[0]) throw new Error("seed changed");
    await backend.brains.restoreShared("p-offertes", { commit: ticked.commit, path: "taken.md", seen: history[0].commit });
    expect((await backend.brains.history("p-offertes", "shared"))[0]?.created).toEqual([]);
  });

  it("?terugzetten=weghalen zegt niet wat een wijziging maakte, en weigert alleen bij de wijziging die de notitie maakte (slotronde, review-2 rij 1)", async () => {
    const backend = demo("?terugzetten=weghalen");
    const history = await backend.brains.history("p-offertes", "shared");
    expect(history.every((entry) => entry.created.length === 0)).toBe(true);
    const made = history.at(-1);
    const changed = history.find((entry) => entry.title === "Kortingsbeleid bijgewerkt");
    if (!made || !changed || !history[0]) throw new Error("seed changed");
    await expect(backend.brains.restoreShared("p-offertes", { commit: made.commit, path: "30 Resources/Kortingsbeleid.md", seen: history[0].commit })).rejects.toMatchObject({ code: "would_remove", status: 409 });
    await expect(backend.brains.restoreShared("p-offertes", { commit: changed.commit, path: "30 Resources/Kortingsbeleid.md", seen: history[0].commit })).resolves.toMatchObject({});
  });
});
