import { describe, expect, it } from "vitest";

import { BackendError } from "../types";
import { resolveDefaultFolder } from "./default-folder";

const noDesktop = async () => null;

describe("resolveDefaultFolder", () => {
  it("follows the BonzaiWork folder the projects already live in", async () => {
    expect(await resolveDefaultFolder({ known: ["/home/jij/BonzaiWork/Offertes"], desktopHome: noDesktop })).toBe("/home/jij/BonzaiWork");
  });

  it("never takes a project's werkmap in Mijn agent for the BonzaiWork folder", async () => {
    const known = ["/home/jij/BonzaiWork/Mijn agent/10 Projects/Offertes", "/home/jij/BonzaiWork/Mijn agent/10 Projects/Klantenservice"];
    expect(await resolveDefaultFolder({ known, desktopHome: noDesktop })).toBe("/home/jij/BonzaiWork");
    // The home folder is found all the same: the agent goes beside it, never inside `10 Projects`.
    expect(await resolveDefaultFolder({ known: [known[0] ?? ""], desktopHome: noDesktop })).not.toContain("10 Projects");
  });

  it("puts the BonzaiWork folder in the home folder of an existing project", async () => {
    expect(await resolveDefaultFolder({ known: ["C:\\Users\\jij\\Documenten\\Los"], desktopHome: noDesktop })).toBe("C:\\Users\\jij\\BonzaiWork");
  });

  it("asks the desktop app for the home folder on a server with no project yet (the first start)", async () => {
    expect(await resolveDefaultFolder({ known: [], desktopHome: async () => "/tmp/profiel" })).toBe("/tmp/profiel/BonzaiWork");
  });

  it("says folder_required, without pointing to a setting that is gone (A20), when nothing knows the home folder", async () => {
    const failure = await resolveDefaultFolder({ known: [], desktopHome: noDesktop }).catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(BackendError);
    expect(failure).toMatchObject({ code: "folder_required" });
    expect(failure instanceof BackendError ? failure.message : "").not.toContain("Instellingen");
  });
});
