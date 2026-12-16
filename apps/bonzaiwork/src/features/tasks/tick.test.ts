import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BackendError } from "~/backend/types";
import { copy } from "~/copy";

import { isListStale, isTodoChanged, teamErrorText, tickFailureText } from "./team-errors";
import { startTeamTick, TEAM_TICK_MS, useTickStore, undoTeamTick } from "./tick";

const flush = async () => {
  for (let index = 0; index < 5; index += 1) await Promise.resolve();
};

function effects(send: () => Promise<void> = async () => undefined) {
  return { send: vi.fn(send), sent: vi.fn(), failed: vi.fn() };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  for (const id of Object.keys(useTickStore.getState().ticks)) undoTeamTick(id);
  vi.useRealTimers();
});

describe("een taak van het team afvinken: vijf seconden (T1)", () => {
  it("toont de nieuwe stand meteen, zonder de server te vragen", () => {
    const run = effects();
    startTeamTick({ todoId: "t1", text: "Offerte nalopen", done: true }, run);
    expect(useTickStore.getState().ticks.t1).toMatchObject({ done: true, state: "waiting" });
    expect(run.send).not.toHaveBeenCalled();
  });

  it("stuurt niets als je binnen vijf seconden terugdraait", async () => {
    const run = effects();
    startTeamTick({ todoId: "t1", text: "Offerte nalopen", done: true }, run);
    vi.advanceTimersByTime(TEAM_TICK_MS - 1);
    expect(undoTeamTick("t1")).toBe(true);
    vi.advanceTimersByTime(TEAM_TICK_MS * 2);
    await flush();
    expect(run.send).not.toHaveBeenCalled();
    expect(useTickStore.getState().ticks.t1).toBeUndefined();
  });

  it("vraagt de server na vijf seconden precies één keer, ook bij een tweede klik", async () => {
    const run = effects();
    startTeamTick({ todoId: "t1", text: "Offerte nalopen", done: true }, run);
    startTeamTick({ todoId: "t1", text: "Offerte nalopen", done: true }, run);
    vi.advanceTimersByTime(TEAM_TICK_MS - 1);
    expect(run.send).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    await flush();
    vi.advanceTimersByTime(TEAM_TICK_MS * 2);
    await flush();
    expect(run.send).toHaveBeenCalledTimes(1);
    expect(run.sent).toHaveBeenCalledTimes(1);
    expect(useTickStore.getState().ticks.t1).toBeUndefined();
  });

  it("kan niet meer terug zodra hij gestuurd wordt", async () => {
    let release: () => void = () => undefined;
    const run = effects(() => new Promise<void>((resolve) => (release = resolve)));
    startTeamTick({ todoId: "t1", text: "Offerte nalopen", done: true }, run);
    vi.advanceTimersByTime(TEAM_TICK_MS);
    await flush();
    expect(useTickStore.getState().ticks.t1?.state).toBe("sending");
    expect(undoTeamTick("t1")).toBe(false);
    release();
    await flush();
    expect(useTickStore.getState().ticks.t1).toBeUndefined();
  });

  it("zet de taak bij een fout terug zoals hij stond, en zegt dan waarom", async () => {
    const failure = new BackendError("offline", "server", 503);
    const order: string[] = [];
    const run = effects(async () => {
      throw failure;
    });
    run.failed.mockImplementation(() => void order.push(useTickStore.getState().ticks.t1 ? "nog afgevinkt" : "terug"));
    startTeamTick({ todoId: "t1", text: "Offerte nalopen", done: true }, run);
    vi.advanceTimersByTime(TEAM_TICK_MS);
    await flush();
    expect(run.failed).toHaveBeenCalledWith(failure);
    expect(order).toEqual(["terug"]);
    expect(run.sent).not.toHaveBeenCalled();
  });
});

describe("een zin per foutcode", () => {
  it("geeft voor elke code van het team de eigen zin van de app", () => {
    for (const [code, sentence] of Object.entries(copy.team.errors)) expect(teamErrorText(new BackendError(code, "de zin van de server", 409))).toBe(sentence);
  });

  it("zegt bij een ontbrekende naam waar je naam en e-mail invult: de ene zin voor die code", () => {
    // The client gives every route the sentence of the server's table (live/http.ts); a team action keeps it.
    expect(copy.errors.server.author_missing).toContain("Instellingen › Mijn agent");
    expect(teamErrorText(new BackendError("author_missing", copy.errors.server.author_missing, 409))).toBe(copy.errors.server.author_missing);
  });

  it("zegt bij afvinken dat er niets is afgevinkt, ook als de lijst of de plek van het team het weigert (review van App 2, rij 9)", () => {
    for (const code of ["refused_too_large", "refused_path"]) {
      const said = tickFailureText(new BackendError(code, "de zin van de server", 409), true, null);
      expect(said.startsWith("Niet afgevinkt")).toBe(true);
    }
  });

  it("zegt bij weer openzetten wat er niet gebeurde, en noemt de taak waar geen rij hem toont (juistheid K4)", () => {
    const offline = new BackendError("offline", "x", 503);
    expect(tickFailureText(offline, false, null)).toBe(copy.team.tick.failed(false, copy.team.tick.causes.offline, null));
    expect(tickFailureText(offline, false, null).startsWith("Niet weer open gezet")).toBe(true);
    expect(tickFailureText(offline, true, "Offerte nalopen")).toBe("'Offerte nalopen' is niet afgevinkt: " + copy.team.tick.causes.offline);
    expect(tickFailureText(new BackendError("todo_changed", "x", 409), false, "Offerte nalopen")).toBe(copy.team.tick.changed("Offerte nalopen", false));
  });

  it("houdt bij een andere fout de eigen zin", () => {
    expect(teamErrorText(new BackendError("iets_anders", "Een eigen zin.", 409))).toBe("Een eigen zin.");
  });

  it("weet wanneer de lijst opnieuw moet", () => {
    expect(isTodoChanged(new BackendError("todo_changed", "x", 409))).toBe(true);
    expect(isTodoChanged(new BackendError("offline", "x", 503))).toBe(false);
    // After a tick of the team also when the to-do is gone (B3).
    expect(isListStale(new BackendError("todo_not_found", "x", 404))).toBe(true);
    expect(isListStale(new BackendError("todo_changed", "x", 409))).toBe(true);
    expect(isListStale(new BackendError("offline", "x", 503))).toBe(false);
  });
});
