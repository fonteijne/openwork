import { describe, expect, it } from "vitest";

import { BackendError } from "../types";
import { resolveDefaultFolder } from "./default-folder";

const noDesktop = async () => null;

describe("resolveDefaultFolder", () => {
  it("takes the folder the person set, without a trailing slash", async () => {
    expect(await resolveDefaultFolder({ stored: "/data/werk/", known: [], desktopHome: noDesktop })).toBe("/data/werk");
  });

  it("follows the BonzaiWork folder the projects already live in", async () => {
    expect(await resolveDefaultFolder({ stored: undefined, known: ["/home/jij/BonzaiWork/Offertes"], desktopHome: noDesktop })).toBe("/home/jij/BonzaiWork");
  });

  it("never takes a project's werkmap in Mijn agent for the BonzaiWork folder", async () => {
    const known = ["/home/jij/BonzaiWork/Mijn agent/10 Projects/Offertes", "/home/jij/BonzaiWork/Mijn agent/10 Projects/Klantenservice"];
    expect(await resolveDefaultFolder({ stored: undefined, known, desktopHome: noDesktop })).toBe("/home/jij/BonzaiWork");
    // The home folder is found all the same: the agent goes beside it, never inside `10 Projects`.
    expect(await resolveDefaultFolder({ stored: undefined, known: [known[0] ?? ""], desktopHome: noDesktop })).not.toContain("10 Projects");
  });

  it("puts a folder that starts with ~ in the home folder of an existing project", async () => {
    expect(await resolveDefaultFolder({ stored: "~/Projecten", known: ["C:\\Users\\jij\\Documenten\\Los"], desktopHome: noDesktop })).toBe("C:\\Users\\jij\\Projecten");
  });

  it("asks the desktop app for the home folder on a server with no project yet (the first start)", async () => {
    expect(await resolveDefaultFolder({ stored: undefined, known: [], desktopHome: async () => "/tmp/profiel" })).toBe("/tmp/profiel/BonzaiWork");
    expect(await resolveDefaultFolder({ stored: "~/Werk", known: [], desktopHome: async () => "/Users/jij" })).toBe("/Users/jij/Werk");
  });

  it("says folder_required when nothing knows the home folder", async () => {
    const failure = await resolveDefaultFolder({ stored: undefined, known: [], desktopHome: noDesktop }).catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(BackendError);
    expect(failure).toMatchObject({ code: "folder_required" });
  });
});
