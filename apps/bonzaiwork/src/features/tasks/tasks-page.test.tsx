// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("~/components/ui/toast", async (importOriginal) => ({ ...(await importOriginal<typeof import("~/components/ui/toast")>()), toast: vi.fn() }));
vi.mock("~/components/ui/failure", async (importOriginal) => ({ ...(await importOriginal<typeof import("~/components/ui/failure")>()), reportFailure: vi.fn() }));

import { BackendProvider } from "~/backend/context";
import { createDemoBackend } from "~/backend/demo";
import { keys } from "~/backend/queries";
import { BackendError, type Backend } from "~/backend/types";
import { copy } from "~/copy";

import { reportFailure } from "~/components/ui/failure";
import { toast } from "~/components/ui/toast";

import { TasksPage } from "./tasks-page";
import { dismissTeamTickFailure, TEAM_TICK_MS, useTickStore, undoTeamTick } from "./tick";

Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

let host: HTMLElement;
let root: Root;

const demo = () => createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false });

async function render(backend: Backend, client = new QueryClient({ defaultOptions: { queries: { retry: false } } })) {
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <BackendProvider backend={backend}>
          <TasksPage />
        </BackendProvider>
      </QueryClientProvider>,
    );
  });
  // Let the queries settle.
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
}

beforeEach(() => {
  localStorage.clear();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  act(() => root.unmount());
  host.remove();
  for (const id of Object.keys(useTickStore.getState().ticks)) undoTeamTick(id);
  // A failure stays until its row is closed: close those of every to-do the demo has.
  const view = await demo().today.view();
  for (const row of view.upcoming) if (row.kind === "todo") dismissTeamTickFailure(row.todo.id);
  for (const entry of view.done) dismissTeamTickFailure(entry.todoId);
  vi.useRealTimers();
  vi.mocked(toast).mockClear();
  vi.mocked(reportFailure).mockClear();
  window.history.replaceState({}, "", "/");
});

describe("Taken", () => {
  it("omits cached team tasks and share actions without switching off personal tasks", async () => {
    const team = demo();
    const view = await team.today.view();
    expect(view.upcoming.some((row) => row.kind === "todo" && row.todo.layer === "shared")).toBe(true);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(keys.today, view);
    client.setQueryData(keys.brains, await team.brains.list());
    await render({ ...team, capabilities: { ...team.capabilities, teamKnowledge: false } }, client);
    expect(host.textContent).toContain(copy.team.groups.own);
    expect(host.textContent).not.toContain(copy.team.groups.shared);
    expect(host.querySelector('[data-testid="task-share"]')).toBeNull();
    expect(host.querySelector('[data-testid="task-team"]')).toBeNull();
    expect(host.querySelectorAll('[data-testid="task-row"]').length).toBeGreaterThan(0);
  });

  it("toont de taken per emmer als de agent aan staat", async () => {
    await render(demo());
    expect(host.querySelector('[data-testid="tasks-bucket-late"]')).not.toBeNull();
    expect(host.querySelectorAll('[data-testid="task-row"]').length).toBeGreaterThan(0);
    expect(host.querySelector('[data-testid="tasks-add"]')).not.toBeNull();
    // "Taak toevoegen" is quiet, as on Voor jou: it does not win from what the user decides on here (P7, review-2 rij 22).
    expect(host.querySelector('[data-testid="tasks-add"]')?.getAttribute("data-variant")).not.toBe("primary");
  });

  it("zet de focus na afvinken op de volgende taak (S5)", async () => {
    await render(demo());
    const boxes = () => [...host.querySelectorAll<HTMLElement>('[data-testid="task-row"] [role="checkbox"]')];
    const before = boxes().length;
    const second = boxes()[1]?.getAttribute("aria-label");
    expect(second).toBeTruthy();
    boxes()[0]?.focus();
    await act(async () => {
      boxes()[0]?.click();
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    expect(boxes().length).toBe(before - 1);
    expect(document.activeElement?.getAttribute("aria-label")).toBe(second);
  });

  it("zet een afgevinkte taak weer open vanuit Klaar vandaag", async () => {
    const backend = demo();
    const setDone = vi.spyOn(backend.today, "setDone");
    await render(backend);
    await act(async () => {
      host.querySelector<HTMLElement>('[data-testid="task-row"] [role="checkbox"]')?.click();
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    const id = setDone.mock.calls[0]?.[0];
    expect(setDone).toHaveBeenCalledWith(id, true);
    const text = (await backend.today.view()).done.find((entry) => entry.todoId === id)?.text ?? "";
    expect(text).not.toBe("");
    await act(async () => {
      host.querySelector<HTMLElement>('[data-testid="tasks-done"]')?.click();
    });
    const reopen = host.querySelector<HTMLElement>(`[aria-label="${copy.ui2.home.tasks.reopen(text)}"]`);
    expect(reopen).not.toBeNull();
    await act(async () => {
      reopen?.click();
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    expect(setDone).toHaveBeenLastCalledWith(id, false);
  });

  it("toont taken zonder datum in een eigen groep, ook een nieuwe na Toegevoegd (review-d 2)", async () => {
    const backend = demo();
    await render(backend);
    const group = () => host.querySelector('[data-testid="tasks-unlisted"]');
    expect(group()?.textContent).toContain(copy.ui2.home.tasks.unlisted);
    expect(group()?.textContent).toContain("Hoofdstuk 3 uitlezen");
    // Its name does not clash with the group "Later" of Eigen taken, which is within 30 days (laatste ronde, review-2 rij 3).
    expect(copy.ui2.home.tasks.unlisted.toLowerCase()).not.toContain(copy.today.buckets.later.toLowerCase());
    act(() => host.querySelector<HTMLElement>('[data-testid="tasks-add"]')?.click());
    const input = document.querySelector<HTMLInputElement>('[data-testid="today-add-text"]');
    if (!input) throw new Error("geen invoerveld");
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    act(() => {
      setter?.call(input, "Notities ordenen");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () => {
      document.querySelector<HTMLElement>('[data-testid="today-add-save"]')?.click();
      await new Promise((resolve) => setTimeout(resolve, 200));
    });
    expect(toast).toHaveBeenCalledWith(copy.today.added);
    expect(group()?.textContent).toContain("Notities ordenen");
    // No link to a page that shows none of them.
    expect(group()?.querySelector("a")).toBeNull();
  });

  it("zegt in de groep zonder datum welke taak van het team is (K4)", async () => {
    const backend = demo();
    const view = await backend.today.view();
    const own = view.unlisted[0];
    if (!own) throw new Error("seed changed");
    const team = { ...own, id: "t-team-zonder-datum", text: "Draaiboek nalopen", layer: "shared" as const };
    vi.spyOn(backend.today, "view").mockResolvedValue({ ...view, unlisted: [own, team] });
    await render(backend);
    const rows = [...host.querySelectorAll<HTMLElement>('[data-testid="tasks-unlisted"] [data-testid="task-row"]')];
    expect(rows.find((row) => row.textContent?.includes("Draaiboek nalopen"))?.querySelector('[data-testid="task-team"]')?.textContent).toBe(copy.ui2.home.tasks.teamTask);
    expect(rows.find((row) => row.textContent?.includes(own.text))?.querySelector('[data-testid="task-team"]')).toBeNull();
  });

  it("is zichtbaar op slot zonder agent op de server, met de reden (P4)", async () => {
    const backend = demo();
    await render({ ...backend, capabilities: { ...backend.capabilities, today: false } });
    const locked = host.querySelector('[data-testid="tasks-locked"]');
    expect(locked?.textContent).toContain(copy.ui2.home.tasks.lockedTitle);
    expect(locked?.textContent).toContain(copy.ui2.home.tasks.lockedReason);
    // "Taak toevoegen" keeps its place, locked, with the reason for screen readers.
    const add = host.querySelector<HTMLButtonElement>('[data-testid="tasks-add"]');
    expect(add?.disabled).toBe(true);
    expect(add?.getAttribute("aria-describedby")).toBeTruthy();
    expect(host.textContent).toContain(copy.ui2.home.tasks.addLocked);
  });

  it("zegt waar je de agent aanzet als hij uit staat", async () => {
    const backend = demo();
    const view = await backend.today.view();
    vi.spyOn(backend.today, "view").mockResolvedValue({ ...view, enabled: false, upcoming: [], start: null });
    await render(backend);
    expect(host.textContent).toContain(copy.ui2.home.tasks.offTitle);
    const button = host.querySelector<HTMLButtonElement>('[data-testid="tasks-agent-settings"]');
    act(() => button?.click());
    expect(window.location.hash).toBe("#/instellingen/agent");
    expect(host.querySelector('[data-testid="tasks-add"]')).toBeNull();
  });
});

const rowOf = (text: string) => [...host.querySelectorAll<HTMLElement>('[data-testid="task-row"]')].find((row) => row.textContent?.includes(text)) ?? null;
const boxOf = (text: string) => rowOf(text)?.querySelector<HTMLElement>('[role="checkbox"]') ?? null;
/**
 * One click on a row's box. happy-dom lets the label pass a click on the box on to the hidden input as
 * well (two changes, where a browser gives one); the hidden input alone is the one change.
 */
const tickRow = (text: string) => act(() => rowOf(text)?.querySelector<HTMLInputElement>('input[type="checkbox"]')?.click());

/** Fake clocks from here on; time still runs, so the queries settle, and `advance` jumps over the five seconds. */
function fakeClock() {
  vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ["setTimeout", "clearTimeout"] });
}

async function advance(ms: number) {
  await act(async () => {
    vi.advanceTimersByTime(ms);
    for (let index = 0; index < 10; index += 1) await Promise.resolve();
  });
}

/** "Delen met het team" on a row, and the confirmation with its preview. */
async function openShare(text: string) {
  await act(async () => {
    rowOf(text)?.querySelector<HTMLElement>('[data-testid="task-share"]')?.click();
    await new Promise((resolve) => setTimeout(resolve, 150));
  });
  for (let index = 0; index < 40 && !document.querySelector('[data-testid="share-todo-line"], [data-refused="true"]'); index += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
  }
}

/** The brains list (which projects have a shared layer) comes a little later than the to-dos. */
async function brainsLoaded() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 300));
  });
}

describe("Taken: eigen taken en taken van het team (fase 6)", () => {
  it("toont twee groepen: eerst de eigen taken, dan die van het team", async () => {
    await render(demo());
    const groups = [...host.querySelectorAll('[data-testid^="tasks-group-"]')].map((group) => group.getAttribute("data-testid"));
    expect(groups).toEqual(["tasks-group-own", "tasks-group-shared"]);
    expect(host.querySelector('[data-testid="tasks-group-own"]')?.textContent).toContain(copy.team.groups.own);
    expect(host.querySelector('[data-testid="tasks-group-shared"]')?.textContent).toContain(copy.team.groups.shared);
    for (const row of host.querySelectorAll('[data-testid="tasks-group-shared"] [data-testid="task-row"]')) expect(row.getAttribute("data-layer")).toBe("shared");
  });

  it("biedt Delen met het team alleen bij een eigen taak van een project met een gedeelde laag", async () => {
    await render(demo());
    await brainsLoaded();
    const shareable = [...host.querySelectorAll<HTMLElement>('[data-testid="task-share"]')].map((button) => button.closest("li"));
    expect(shareable.length).toBeGreaterThan(0);
    for (const row of shareable) expect(row?.getAttribute("data-layer")).toBe("own");
    // Own, in a project with a layer: yes; own in a project without one, and the team's: no.
    expect(rowOf("Prijslijst 2027")?.querySelector('[data-testid="task-share"]')).not.toBeNull();
    expect(rowOf("Demo voorbereiden")?.querySelector('[data-testid="task-share"]')).toBeNull();
    expect(rowOf("Offerte voor de gemeente")?.querySelector('[data-testid="task-share"]')).toBeNull();
  });

  it("vinkt een taak van het team pas na vijf seconden af, en binnen die tijd terugdraaien stuurt niets", async () => {
    const backend = demo();
    const setDone = vi.spyOn(backend.today, "setDone");
    await render(backend);
    fakeClock();
    tickRow("Offerte voor de gemeente");
    expect(boxOf("Offerte voor de gemeente")?.getAttribute("aria-checked")).toBe("true");
    expect(rowOf("Offerte voor de gemeente")?.textContent).toContain(copy.team.tick.waitingDone);
    await advance(TEAM_TICK_MS - 100);
    expect(setDone).not.toHaveBeenCalled();
    act(() => rowOf("Offerte voor de gemeente")?.querySelector<HTMLElement>('[data-testid="team-tick-undo"]')?.click());
    await advance(TEAM_TICK_MS * 2);
    expect(setDone).not.toHaveBeenCalled();
    expect(boxOf("Offerte voor de gemeente")?.getAttribute("aria-checked")).toBe("false");
  });

  it("vraagt de server na vijf seconden één keer, ook als je intussen een andere pagina opent", async () => {
    const backend = demo();
    const setDone = vi.spyOn(backend.today, "setDone");
    await render(backend);
    fakeClock();
    const id = (await backend.today.view()).upcoming.flatMap((row) => (row.kind === "todo" && row.todo.text.startsWith("Offerte voor de gemeente") ? [row.todo.id] : []))[0];
    tickRow("Offerte voor de gemeente");
    // Another page: Taken is gone, the wait goes on.
    act(() => root.render(<p>Een andere pagina</p>));
    await advance(TEAM_TICK_MS);
    await advance(100);
    expect(setDone).toHaveBeenCalledTimes(1);
    expect(setDone).toHaveBeenCalledWith(id, true);
    expect((await backend.today.view()).done.some((entry) => entry.todoId === id && entry.layer === "shared")).toBe(true);
  });

  it("zet de taak bij een fout terug zoals hij stond, met de zin voor de code", async () => {
    window.history.replaceState({}, "", "/?taak=offline");
    const backend = demo();
    await render(backend);
    fakeClock();
    tickRow("Offerte voor de gemeente");
    await advance(TEAM_TICK_MS);
    await advance(100);
    expect(boxOf("Offerte voor de gemeente")?.getAttribute("aria-checked")).toBe("false");
    expect(rowOf("Offerte voor de gemeente")?.querySelector('[data-testid="team-tick-state"]')).toBeNull();
    // De fout staat in de rij zelf, per handeling, met opnieuw proberen, tot je hem sluit (A58, A62).
    const failed = rowOf("Offerte voor de gemeente")?.querySelector('[data-testid="team-tick-failed"]');
    expect(failed?.textContent).toContain(copy.team.tick.failed(true, copy.team.tick.causes.offline, null));
    expect(failed?.querySelector('[data-testid="team-tick-retry"]')).not.toBeNull();
    await advance(TEAM_TICK_MS * 3);
    expect(rowOf("Offerte voor de gemeente")?.querySelector('[data-testid="team-tick-failed"]')).not.toBeNull();
    act(() => failed?.querySelector<HTMLElement>('[data-testid="team-tick-dismiss"]')?.click());
    expect(rowOf("Offerte voor de gemeente")?.querySelector('[data-testid="team-tick-failed"]')).toBeNull();
  });

  it("zegt het in een melding als de taak bij het team veranderde: de rij heeft daarna een ander id (review van App 2, rij 3)", async () => {
    window.history.replaceState({}, "", "/?taak=veranderd");
    const backend = demo();
    await render(backend);
    fakeClock();
    tickRow("Offerte voor de gemeente");
    await advance(TEAM_TICK_MS);
    await advance(100);
    // Which to-do, by its text (slotronde, review-2 rij 8).
    expect(reportFailure).toHaveBeenCalledWith(copy.team.tick.changed("Offerte voor de gemeente nalopen en versturen", true), expect.anything());
    // Not on a row: the row of the old id is gone once the list is read again.
    expect(host.querySelector('[data-testid="team-tick-failed"]')).toBeNull();
    expect(toast).not.toHaveBeenCalledWith(copy.team.tick.doneForTeam);
  });

  it("zegt het in een melding als je binnen de vijf seconden naar een andere pagina ging (review van App 2, rij 3)", async () => {
    window.history.replaceState({}, "", "/?taak=offline");
    const backend = demo();
    await render(backend);
    fakeClock();
    tickRow("Offerte voor de gemeente");
    await advance(1_000);
    // Another page: Taken is gone, and no row can say why.
    act(() => root.render(<p>Een andere pagina</p>));
    await advance(TEAM_TICK_MS);
    await advance(100);
    expect(reportFailure).toHaveBeenCalledWith(copy.team.tick.failed(true, copy.team.tick.causes.offline, "Offerte voor de gemeente nalopen en versturen"), expect.objectContaining({ action: expect.objectContaining({ label: copy.team.retry }) }));
    // Trying again from the notice sends at once: no wait that no row shows (K3).
    const setDone = vi.spyOn(backend.today, "setDone");
    const call = vi.mocked(reportFailure).mock.calls.find(([text]) => text === copy.team.tick.failed(true, copy.team.tick.causes.offline, "Offerte voor de gemeente nalopen en versturen"));
    act(() => call?.[1]?.action?.onClick());
    await advance(10);
    expect(setDone).toHaveBeenCalledTimes(1);
  });

  it.each([["geen-laag", () => copy.team.tick.noLayer("Offertes 2026", true), "team-tick-layer"]])("zegt bij ?taak=%s wat het afvinken tegenhoudt als slot, met de knop die helpt (slotronde, review-2 rij 9, 12)", async (value, sentence, button) => {
    window.history.replaceState({}, "", `/?taak=${value}`);
    await render(demo());
    await brainsLoaded();
    fakeClock();
    tickRow("Offerte voor de gemeente");
    await advance(TEAM_TICK_MS);
    await advance(100);
    const failed = rowOf("Offerte voor de gemeente")?.querySelector('[data-testid="team-tick-failed"]');
    expect(failed?.getAttribute("data-locked")).toBe("true");
    expect(failed?.textContent).toContain(sentence());
    expect(failed?.querySelector(`[data-testid="${button}"]`)).not.toBeNull();
  });

  it("vraagt bij ?taak=geen-auteur vooraf om een naam, bij afvinken en bij delen, in plaats van een naam te noemen die er niet is (laatste ronde, review-2 rij 4)", async () => {
    window.history.replaceState({}, "", "/?taak=geen-auteur");
    const backend = demo();
    const setDone = vi.spyOn(backend.today, "setDone");
    await render(backend);
    await brainsLoaded();
    tickRow("Offerte voor de gemeente");
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 80));
    });
    expect(reportFailure).toHaveBeenCalledWith(copy.team.authorFirst, expect.objectContaining({ action: expect.objectContaining({ label: copy.team.authorAction }) }));
    expect(setDone).not.toHaveBeenCalled();
    await openShare("Prijslijst 2027");
    expect(document.querySelector('[data-testid="share-todo-author"]')?.textContent).toBe(copy.team.authorAction);
    expect(document.querySelector('[data-testid="share-todo-confirm"]')).toBeNull();
  });

  it("biedt bij een taak die het team niet doorlaat een gesprek met de agent aan (A59)", async () => {
    window.history.replaceState({}, "", "/?taak=geweigerd");
    const backend = demo();
    await render(backend);
    fakeClock();
    tickRow("Offerte voor de gemeente");
    await advance(TEAM_TICK_MS);
    await advance(100);
    const failed = rowOf("Offerte voor de gemeente")?.querySelector('[data-testid="team-tick-failed"]');
    expect(failed?.textContent).toContain(copy.team.tick.failed(true, copy.team.tick.causes.refused_secret, null));
    expect(failed?.querySelector('[data-testid="team-tick-ask"]')?.textContent).toBe(copy.team.askAgent);
  });

  it("zegt na de vijf seconden dat het team het nu weet (A64)", async () => {
    const backend = demo();
    await render(backend);
    fakeClock();
    tickRow("Offerte voor de gemeente");
    await advance(TEAM_TICK_MS);
    await advance(200);
    expect(toast).toHaveBeenCalledWith(copy.team.tick.doneForTeam);
  });

  it("vraagt zonder naam eerst de naam, vóór de vijf seconden (A37)", async () => {
    const backend = demo();
    vi.spyOn(backend.brains, "author").mockResolvedValue({ author: null });
    const setDone = vi.spyOn(backend.today, "setDone");
    await render(backend);
    // The name is known before the click: wait until the settings are read.
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 200));
    });
    fakeClock();
    tickRow("Offerte voor de gemeente");
    expect(rowOf("Offerte voor de gemeente")?.querySelector('[data-testid="team-tick-state"]')).toBeNull();
    expect(reportFailure).toHaveBeenCalledWith(copy.team.authorFirst, expect.objectContaining({ action: expect.objectContaining({ label: copy.team.authorAction }) }));
    await advance(TEAM_TICK_MS * 2);
    expect(setDone).not.toHaveBeenCalled();
  });

  it("toont bij Delen met het team eerst de hele regel, ook lang, met eigenaar en datum; zonder klik gaat er niets", async () => {
    const backend = demo();
    const long = `Prijslijst 2027 bijwerken ${"met alle tarieven per pakket en per uur ".repeat(5).trim()}`;
    const added = await backend.today.addTodo({ text: long, projectId: "p-offertes", due: "2026-12-20" });
    const share = vi.spyOn(backend.today, "shareTodo");
    await render(backend);
    await brainsLoaded();
    await openShare(long.slice(0, 40));
    const line = document.querySelector('[data-testid="share-todo-line"]');
    expect(line?.textContent).toBe(`- [ ] ${long} @ik 📅 2026-12-20`);
    expect(line?.className).toContain("whitespace-pre-wrap");
    expect(line?.className).not.toContain("truncate");
    expect(document.body.textContent).toContain(copy.team.share.confirmTitle("Offertes 2026"));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 200));
    });
    expect(share).not.toHaveBeenCalled();
    expect(added.layer).toBe("own");
  });

  it("stuurt na de klik in de bevestiging de versie van de voorvertoning mee", async () => {
    const backend = demo();
    const preview = vi.spyOn(backend.today, "shareTodoPreview");
    const share = vi.spyOn(backend.today, "shareTodo");
    await render(backend);
    await brainsLoaded();
    await openShare("Prijslijst 2027");
    const shown = await preview.mock.results[0]?.value;
    await act(async () => {
      document.querySelector<HTMLElement>('[data-testid="share-todo-confirm"]')?.click();
      await new Promise((resolve) => setTimeout(resolve, 80));
    });
    expect(share).toHaveBeenCalledTimes(1);
    expect(share.mock.calls[0]?.[1]).toBe(shown?.version);
    expect(toast).toHaveBeenCalledWith(copy.team.share.done);
    expect(rowOf("Prijslijst 2027")?.getAttribute("data-layer")).toBe("shared");
  });

  it("zegt bij een geweigerde regel in titel en tekst dat de taak zo niet gedeeld kan worden, met Taak aanpassen (A60)", async () => {
    window.history.replaceState({}, "", "/?taak=geweigerd");
    const backend = demo();
    const share = vi.spyOn(backend.today, "shareTodo");
    await render(backend);
    await brainsLoaded();
    await openShare("Prijslijst 2027");
    // Like the server, the preview already refuses the secret (G94): no line and no button to share.
    expect(document.querySelector('[data-testid="share-todo-line"]')).toBeNull();
    expect(share).not.toHaveBeenCalled();
    // In the words of sharing, with the same button as when ticking (review-d 5).
    // The sentence is the title, once (slotronde, review-2 rij 11).
    expect(document.body.textContent).toContain(copy.team.refused.share.refused_secret);
    expect(document.querySelector('[data-testid="share-todo-confirm"]')).toBeNull();
    expect(document.querySelector('[data-testid="share-todo-change"]')?.textContent).toBe(copy.team.askAgent);
    expect(rowOf("Prijslijst 2027")?.getAttribute("data-layer")).toBe("own");
  });

  it.each(["refused_path", "refused_too_large"] as const)("zegt bij %s in de voorvertoning waarom, zonder knop om te delen of de agent te vragen (G94)", async (code) => {
    const backend = demo();
    vi.spyOn(backend.today, "shareTodoPreview").mockRejectedValue(new BackendError(code, "server", 409));
    await render(backend);
    await brainsLoaded();
    await openShare("Prijslijst 2027");
    expect(document.body.textContent).toContain(copy.team.errors[code]);
    expect(document.querySelector('[data-testid="share-todo-confirm"]')).toBeNull();
    expect(document.querySelector('[data-testid="share-todo-change"]')).toBeNull();
  });

  it("zegt in de bevestiging hoe het team de eigenaar ziet en dat terughalen niet kan (C1, C2)", async () => {
    const backend = demo();
    await render(backend);
    await brainsLoaded();
    await openShare("Prijslijst 2027");
    // One sentence from the copy, about the taak (review-d 3, 4).
    expect(document.querySelector('[data-testid="share-todo-state"]')?.textContent).toBe(copy.team.share.confirmLine({ handle: "@ik", name: "Jij", you: true }));
    expect(copy.team.share.confirmLine({ handle: "@ik", name: "Jij", you: true })).toContain("Your team sees @ik as Jij.");
  });

  it("noemt een eigenaar die al in de taak staat zoals de regel hem noemt, niet als jou (review van App 2, rij 4)", async () => {
    const backend = demo();
    const added = await backend.today.addTodo({ text: "Contract nalezen", projectId: "p-offertes", due: null });
    const view = await backend.today.view();
    // The own to-do names a colleague: the server keeps that owner in the line.
    const todo = { ...added, owner: "collega", mine: false, due: "2026-12-20" };
    vi.spyOn(backend.today, "view").mockResolvedValue({ ...view, upcoming: [{ kind: "todo", key: todo.id, bucket: "week", date: "2026-12-20", todo }] });
    vi.spyOn(backend.today, "shareTodoPreview").mockResolvedValue({ line: "- [ ] Contract nalezen @collega 📅 2026-12-20", version: "v1" });
    await render(backend);
    await brainsLoaded();
    await openShare("Contract nalezen");
    const state = document.querySelector('[data-testid="share-todo-state"]')?.textContent ?? "";
    expect(state).toBe(copy.team.share.confirmLine({ handle: "@collega", name: "Jij", you: false }));
    expect(state).toContain("@collega remains the owner of this task for the team.");
    expect(state).not.toContain("Je team ziet @collega als Jij.");
  });

  it("vraagt zonder naam eerst de naam, in plaats van te delen (A37)", async () => {
    const backend = demo();
    vi.spyOn(backend.brains, "author").mockResolvedValue({ author: null });
    await render(backend);
    await brainsLoaded();
    await openShare("Prijslijst 2027");
    expect(document.querySelector('[data-testid="share-todo-confirm"]')).toBeNull();
    expect(document.querySelector('[data-testid="share-todo-author"]')?.textContent).toBe(copy.team.authorAction);
  });

  it("haalt de lijst opnieuw op als de regel intussen veranderde, en zegt dat", async () => {
    window.history.replaceState({}, "", "/?taak=veranderd");
    const backend = demo();
    const view = vi.spyOn(backend.today, "view");
    await render(backend);
    await brainsLoaded();
    await openShare("Prijslijst 2027");
    const before = view.mock.calls.length;
    await act(async () => {
      document.querySelector<HTMLElement>('[data-testid="share-todo-confirm"]')?.click();
      await new Promise((resolve) => setTimeout(resolve, 80));
    });
    expect(reportFailure).toHaveBeenCalledWith(copy.team.share.changed("Prijslijst 2027 bijwerken"));
    expect(view.mock.calls.length).toBeGreaterThan(before);
  });

  it("laat Klaar op de focusregel wachten als de taak niet in het overzicht staat: dan is hij van het team (A1)", async () => {
    const backend = demo();
    const view = await backend.today.view();
    // A to-do of the team without a date: not in the list, so the app does not know its group.
    const undated = "t-team";
    expect(view.upcoming.some((row) => row.kind === "todo" && row.todo.id === undated)).toBe(false);
    vi.spyOn(backend.today, "view").mockResolvedValue({ ...view, focus: { todoId: undated, title: "Website nalopen op oude prijzen", brainId: "p-offertes", chatId: null, startedAt: Date.now() } });
    const setDone = vi.spyOn(backend.today, "setDone");
    await render(backend);
    fakeClock();
    const line = host.querySelector<HTMLElement>('[data-testid="today-focus"]');
    const done = [...(line?.querySelectorAll<HTMLButtonElement>("button") ?? [])].find((button) => button.textContent === copy.today.done);
    expect(done).toBeTruthy();
    act(() => done?.click());
    expect(line?.querySelector('[data-testid="team-tick-undo"]')).not.toBeNull();
    await advance(TEAM_TICK_MS - 100);
    expect(setDone).not.toHaveBeenCalled();
    await advance(200);
    expect(setDone).toHaveBeenCalledTimes(1);
    expect(setDone).toHaveBeenCalledWith(undated, true);
  });

  it("zet na het versturen van een vinkje van het team de focus op de volgende rij (B2)", async () => {
    const backend = demo();
    await render(backend);
    fakeClock();
    const boxes = () => [...host.querySelectorAll<HTMLElement>('[data-testid="tasks-group-shared"] [data-testid="task-row"] [role="checkbox"]')];
    const ticked = boxes()[0];
    const next = boxes()[1]?.getAttribute("aria-label");
    expect(next).toBeTruthy();
    ticked?.focus();
    act(() => ticked?.closest("li")?.querySelector<HTMLInputElement>('input[type="checkbox"]')?.click());
    await advance(TEAM_TICK_MS);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 100));
    });
    expect(boxes().some((box) => box === ticked)).toBe(false);
    expect(document.activeElement?.getAttribute("aria-label")).toBe(next);
  });

  it("leest de lijst opnieuw als de taak van het team er niet meer is (B3)", async () => {
    const backend = demo();
    vi.spyOn(backend.today, "setDone").mockRejectedValue(new BackendError("todo_not_found", "Deze taak staat niet meer in het brein.", 404));
    const view = vi.spyOn(backend.today, "view");
    await render(backend);
    fakeClock();
    const before = view.mock.calls.length;
    tickRow("Offerte voor de gemeente");
    await advance(TEAM_TICK_MS);
    await advance(100);
    expect(view.mock.calls.length).toBeGreaterThan(before);
  });

  it("stuurt bij twee klikken in hetzelfde ogenblik op Delen met het team één verzoek (B1)", async () => {
    const backend = demo();
    const share = vi.spyOn(backend.today, "shareTodo");
    await render(backend);
    await brainsLoaded();
    await openShare("Prijslijst 2027");
    await act(async () => {
      const button = document.querySelector<HTMLElement>('[data-testid="share-todo-confirm"]');
      button?.click();
      button?.click();
      await new Promise((resolve) => setTimeout(resolve, 80));
    });
    expect(share).toHaveBeenCalledTimes(1);
  });

  it("laat Klaar op Start hier ook vijf seconden wachten, in dezelfde stand als de rij in de lijst", async () => {
    const backend = demo();
    const setDone = vi.spyOn(backend.today, "setDone");
    await render(backend);
    fakeClock();
    const card = host.querySelector<HTMLElement>('[data-testid="today-start"]');
    expect(card?.textContent).toContain("Offerte voor de gemeente");
    const done = [...(card?.querySelectorAll<HTMLButtonElement>("button") ?? [])].find((button) => button.textContent === copy.today.done);
    act(() => done?.click());
    expect(card?.querySelector('[data-testid="team-tick-undo"]')).not.toBeNull();
    expect(boxOf("Offerte voor de gemeente")?.getAttribute("aria-checked")).toBe("true");
    act(() => card?.querySelector<HTMLElement>('[data-testid="team-tick-undo"]')?.click());
    await advance(TEAM_TICK_MS * 2);
    expect(setDone).not.toHaveBeenCalled();
  });

  it("heeft geen los getal bij Start hier, en heet afvinken overal Afvinken, met de groep bij een taak van het team (A55, A56)", async () => {
    await render(demo());
    const heading = host.querySelector("#home-start")?.parentElement;
    expect(heading?.textContent?.replace(copy.today.startHere, "")).not.toMatch(/^\s*\d/);
    const card = host.querySelector<HTMLElement>('[data-testid="today-start"]');
    expect([...(card?.querySelectorAll("button") ?? [])].some((button) => button.textContent === copy.today.done)).toBe(true);
    expect(card?.textContent).toContain("task from the team");
  });

  it("toont bij delen het woord naast het pictogram, zodat het als knop leest (A63)", async () => {
    await render(demo());
    await brainsLoaded();
    expect(rowOf("Prijslijst 2027")?.querySelector('[data-testid="task-share"]')?.textContent).toBe(copy.team.share.short);
  });

  it("zegt zonder teamkennis in één zin dat het project niet meer met een team verbonden is, met de weg erheen (A61)", async () => {
    window.history.replaceState({}, "", "/?taak=geen-laag");
    const backend = demo();
    await render(backend);
    await brainsLoaded();
    await openShare("Prijslijst 2027");
    await act(async () => {
      document.querySelector<HTMLButtonElement>('[data-testid="share-todo-confirm"]')?.click();
      await new Promise((resolve) => setTimeout(resolve, 80));
    });
    // A title for this cause, naming the project; no way through the menus, as the button is there (review-d 6).
    expect(document.querySelector('[data-refused="true"]')).not.toBeNull();
    expect(document.body.textContent).toContain(copy.team.share.noLayerTitle("Offertes 2026"));
    expect(document.querySelector('[data-testid="share-todo-layer"]')?.textContent).toBe(copy.brain.shared.add);
  });
});
