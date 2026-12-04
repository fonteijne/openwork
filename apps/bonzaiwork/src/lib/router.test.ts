import { describe, expect, it } from "vitest";

import { href, isSessionRoute, parse, PROJECT_TABS, projectTabRoute, routeProjectId, routeTab, settingsGroupOf, type Route } from "./router";

describe("routes (brief §3)", () => {
  it("opens on Vandaag and keeps the projects list at #/projecten", () => {
    expect(parse("#/")).toEqual({ name: "home" });
    expect(parse("")).toEqual({ name: "home" });
    expect(parse("#/vandaag")).toEqual({ name: "home" });
    expect(parse("#/projecten")).toEqual({ name: "projects" });
    expect(href({ name: "home" })).toBe("#/");
    expect(href({ name: "projects" })).toBe("#/projecten");
  });

  it("gives a project its tabs", () => {
    expect(parse("#/p/p-offertes")).toEqual({ name: "project", projectId: "p-offertes", chatId: null });
    expect(parse("#/p/p-offertes/c/c-index")).toEqual({ name: "project", projectId: "p-offertes", chatId: "c-index" });
    expect(parse("#/p/p-offertes/bestanden")).toEqual({ name: "project-files", projectId: "p-offertes" });
    expect(parse("#/p/p-offertes/routines/r-week")).toEqual({ name: "project-routines", projectId: "p-offertes", routineId: "r-week" });
    expect(parse("#/p/p-offertes/brein")).toEqual({ name: "project-brain", projectId: "p-offertes" });
    expect(parse("#/p/p-offertes/instellingen/toegang")).toEqual({ name: "project-settings", projectId: "p-offertes", group: "toegang", section: null });
    expect(routeTab(parse("#/p/p-offertes/instellingen"))).toBe("settings");
  });

  it("gives a project the v2 tabs (UI v2 §5)", () => {
    expect(parse("#/p/x/gesprekken")).toEqual({ name: "project-recordings", projectId: "x" });
    expect(parse("#/p/x/updates")).toEqual({ name: "project-updates", projectId: "x" });
    expect(parse("#/p/x/leden")).toEqual({ name: "project-members", projectId: "x" });
    expect(parse("#/p/x/links")).toEqual({ name: "project-links", projectId: "x" });
    expect(parse("#/p/x/routines")).toEqual({ name: "project-routines", projectId: "x", routineId: null });
    expect(parse("#/p/x/instellingen/brein")).toEqual({ name: "project-settings", projectId: "x", group: "brein", section: null });
    expect(href({ name: "project-recordings", projectId: "x" })).toBe("#/p/x/gesprekken");
    expect(href({ name: "project-updates", projectId: "x" })).toBe("#/p/x/updates");
    expect(href({ name: "project-members", projectId: "x" })).toBe("#/p/x/leden");
    expect(href({ name: "project-links", projectId: "x" })).toBe("#/p/x/links");
    expect(href({ name: "project-settings", projectId: "x", group: "brein" })).toBe("#/p/x/instellingen/brein");
    expect(href({ name: "project-brain", projectId: "x" })).toBe("#/p/x/brein");
  });

  it("maps every project route to its tab", () => {
    const cases: [string, ReturnType<typeof routeTab>][] = [
      ["#/p/x", "sessions"],
      ["#/p/x/c/c1", "sessions"],
      ["#/p/x/gesprekken", "recordings"],
      ["#/p/x/bestanden", "files"],
      ["#/p/x/instellingen/files", "files"],
      ["#/p/x/updates", "updates"],
      ["#/p/x/routines", "updates"],
      ["#/p/x/routines/r1", "updates"],
      ["#/p/x/leden", "members"],
      ["#/p/x/links", "links"],
      ["#/p/x/brein", "settings"],
      ["#/p/x/instellingen/brain", "settings"],
      ["#/p/x/instellingen/brein", "settings"],
      ["#/p/x/instellingen/agent", "settings"],
      ["#/", null],
      ["#/taken", null],
      ["#/nieuw/x", null],
    ];
    for (const [hash, tab] of cases) expect([hash, routeTab(parse(hash))]).toEqual([hash, tab]);
    for (const tab of PROJECT_TABS) expect(routeTab(projectTabRoute("x", tab))).toBe(tab);
    expect(href(projectTabRoute("x", "sessions"))).toBe("#/p/x");
    expect(href(projectTabRoute("x", "settings"))).toBe("#/p/x/instellingen");
  });

  it("keeps the old settings sections as aliases (decision S1)", () => {
    expect(parse("#/p/x/instellingen/key")).toEqual({ name: "project-settings", projectId: "x", group: "toegang", section: "key" });
    expect(parse("#/p/x/instellingen/connections")).toEqual({ name: "project-settings", projectId: "x", group: "toegang", section: "connections" });
    expect(parse("#/p/x/instellingen/files")).toEqual({ name: "project-files", projectId: "x" });
    expect(parse("#/p/x/instellingen/brain")).toEqual({ name: "project-brain", projectId: "x" });
    expect(href({ name: "project-settings", projectId: "x", section: "key" })).toBe("#/p/x/instellingen/toegang");
    expect(href({ name: "project-settings", projectId: "x", section: "files" })).toBe("#/p/x/bestanden");
    expect(href({ name: "project-settings", projectId: "x", section: "general" })).toBe("#/p/x/instellingen");
    expect(settingsGroupOf("activity")).toBe("technisch");
  });

  it("puts the old brain section in the new Brein group", () => {
    // `instellingen/brain` keeps landing on the brain route, which the Instellingen tab shows as group Brein.
    expect(parse("#/p/x/instellingen/brain")).toEqual({ name: "project-brain", projectId: "x" });
    expect(href({ name: "project-settings", projectId: "x", section: "brain" })).toBe("#/p/x/brein");
    expect(settingsGroupOf("brain")).toBe("brein");
    expect(settingsGroupOf("files")).toBe("project");
    expect(settingsGroupOf(null)).toBe("project");
    expect(parse("#/p/x/instellingen/permissions")).toEqual({ name: "project-settings", projectId: "x", group: "toegang", section: "permissions" });
    expect(parse("#/p/x/instellingen/skills")).toEqual({ name: "project-settings", projectId: "x", group: "agent", section: "skills" });
    expect(parse("#/p/x/instellingen/onbekend")).toEqual({ name: "project-settings", projectId: "x", group: "project", section: null });
  });

  it("has app-level pages and a not-found route", () => {
    expect(parse("#/routines")).toEqual({ name: "routines", routineId: null });
    expect(parse("#/brein")).toEqual({ name: "brain" });
    expect(parse("#/instellingen")).toEqual({ name: "settings", group: null });
    expect(parse("#/instellingen/weergave")).toEqual({ name: "settings", group: "weergave" });
    expect(parse("#/welkom")).toEqual({ name: "onboarding" });
    expect(parse("#/bestaat-niet")).toEqual({ name: "not-found" });
    expect(parse("#/p/x/onbekend")).toEqual({ name: "not-found" });
    expect(href({ name: "settings" })).toBe("#/instellingen");
    expect(href({ name: "settings", group: "agenda" })).toBe("#/instellingen/agenda");
  });

  it("has the v2 app pages: Voor jou, Taken, Gesprekken, Sessies and Nieuw gesprek", () => {
    expect(parse("#/voor-jou")).toEqual({ name: "home" });
    expect(parse("#/taken")).toEqual({ name: "tasks" });
    expect(parse("#/gesprekken")).toEqual({ name: "recordings" });
    expect(parse("#/gesprekken/g-1")).toEqual({ name: "recording", recordingId: "g-1" });
    expect(parse("#/sessies")).toEqual({ name: "sessions" });
    expect(parse("#/nieuw")).toEqual({ name: "new-session", projectId: null });
    expect(parse("#/nieuw/p-offertes")).toEqual({ name: "new-session", projectId: "p-offertes" });
    expect(href({ name: "tasks" })).toBe("#/taken");
    expect(href({ name: "recordings" })).toBe("#/gesprekken");
    expect(href({ name: "recording", recordingId: "g 1" })).toBe("#/gesprekken/g%201");
    expect(href({ name: "sessions" })).toBe("#/sessies");
    expect(href({ name: "new-session", projectId: null })).toBe("#/nieuw");
    expect(href({ name: "new-session", projectId: "p-offertes" })).toBe("#/nieuw/p-offertes");
    expect(href({ name: "not-found" })).toBe("#/niet-gevonden");
  });

  it("round-trips every route through href and parse", () => {
    const routes: Route[] = [
      { name: "home" },
      { name: "tasks" },
      { name: "recordings" },
      { name: "recording", recordingId: "r/1" },
      { name: "sessions" },
      { name: "new-session", projectId: null },
      { name: "new-session", projectId: "p 1" },
      { name: "projects" },
      { name: "onboarding" },
      { name: "project", projectId: "p", chatId: null },
      { name: "project", projectId: "p", chatId: "c" },
      { name: "project-recordings", projectId: "p" },
      { name: "project-files", projectId: "p" },
      { name: "project-updates", projectId: "p" },
      { name: "project-routines", projectId: "p", routineId: null },
      { name: "project-routines", projectId: "p", routineId: "r" },
      { name: "project-members", projectId: "p" },
      { name: "project-links", projectId: "p" },
      { name: "project-brain", projectId: "p" },
      { name: "project-settings", projectId: "p", group: "project", section: null },
      { name: "project-settings", projectId: "p", group: "brein", section: null },
      { name: "routines", routineId: null },
      { name: "routines", routineId: "r" },
      { name: "brain" },
      { name: "settings", group: null },
      { name: "settings", group: "technisch" },
    ];
    for (const route of routes) expect(parse(href(route))).toEqual(route);
  });

  it("knows the project and whether a route is a session", () => {
    expect(routeProjectId(parse("#/p/x/leden"))).toBe("x");
    expect(routeProjectId(parse("#/nieuw/x"))).toBe("x");
    expect(routeProjectId(parse("#/nieuw"))).toBeNull();
    expect(routeProjectId(parse("#/taken"))).toBeNull();
    expect(isSessionRoute(parse("#/p/x/c/c1"))).toBe(true);
    expect(isSessionRoute(parse("#/p/x"))).toBe(false);
    expect(isSessionRoute(parse("#/sessies"))).toBe(false);
    expect(parse("#/p/x/c")).toEqual({ name: "not-found" });
    expect(parse("#/p/x/c/c1?bestand=a.md")).toEqual({ name: "project", projectId: "x", chatId: "c1" });
  });

  it("encodes ids", () => {
    expect(href({ name: "project", projectId: "a b", chatId: "c/d" })).toBe("#/p/a%20b/c/c%2Fd");
    expect(parse("#/p/a%20b/c/c%2Fd")).toEqual({ name: "project", projectId: "a b", chatId: "c/d" });
  });
});
