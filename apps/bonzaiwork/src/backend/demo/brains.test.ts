import { describe, expect, it } from "vitest";

import { BackendError } from "../types";
import { createDemoBackend } from "./index";

// The full demo runs without a browser, and so without storage: every backend starts from its seed.
const demo = (empty: boolean) => createDemoBackend({ empty, keyMode: "workspace", engineV2: false, noPreferred: false });
const project = (name: string) => ({ name, description: null, color: "jade" as const, icon: "folder" as const, folderPath: null, instructions: null, defaultModel: null, allowedModels: null });

describe("demo: het persoonlijke brein", () => {
  it("is er altijd in de gewone demo", async () => {
    const backend = demo(false);
    const personal = (await backend.brains.list()).filter((brain) => brain.status.kind === "personal");
    expect(personal.map((brain) => brain.projectId)).toEqual(["p-mijn-brein"]);
    expect((await backend.brains.harness()).personalId).toBe("p-mijn-brein");
  });

  it("kan niet worden losgekoppeld, zoals op de server", async () => {
    const backend = demo(false);
    const failure = await backend.brains.unregister("p-mijn-brein").catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(BackendError);
    expect(failure).toMatchObject({ code: "personal_required" });
    expect((await backend.brains.list()).some((brain) => brain.status.kind === "personal")).toBe(true);
    // Een projectbrein kan het wel.
    await backend.brains.unregister("p-service");
    expect((await backend.brains.list()).some((brain) => brain.projectId === "p-service")).toBe(false);
    // Een project dat geen brein (meer) is: de server antwoordt ok en doet niets.
    await backend.brains.unregister("p-service");
  });

  it("blijft als project staan: weghalen en archiveren worden geweigerd, bij een gewoon project niet", async () => {
    const backend = demo(false);
    for (const attempt of [() => backend.projects.remove("p-mijn-brein"), () => backend.projects.update("p-mijn-brein", { archived: true })]) {
      const failure = await attempt().then(() => null, (error: unknown) => error);
      expect(failure).toBeInstanceOf(BackendError);
      expect(failure).toMatchObject({ code: "personal_required" });
    }
    const listed = await backend.projects.list();
    expect(listed.find((entry) => entry.id === "p-mijn-brein")?.archivedAt).toBeNull();
    // Een ander project kan het wel.
    await backend.projects.update("p-service", { archived: true });
    await backend.projects.remove("p-service");
    expect((await backend.projects.list()).some((entry) => entry.id === "p-service")).toBe(false);
  });

  it("ontbreekt in de lege demo, de staat vóór de eerste start: geen brein, ook geen los gezaaid", async () => {
    const backend = demo(true);
    expect(await backend.brains.list()).toEqual([]);
    expect((await backend.brains.harness()).personalId).toBeNull();
    expect(await backend.projects.list()).toEqual([]);
  });

  it("ontstaat in de lege demo door een project te registreren, en dan telt hij", async () => {
    const backend = demo(true);
    const made = await backend.projects.create(project("Mijn agent"));
    await backend.brains.register(made.id, { kind: "personal" });
    expect((await backend.brains.list()).map((brain) => [brain.projectId, brain.status.kind])).toEqual([[made.id, "personal"]]);
    expect((await backend.brains.harness()).personalId).toBe(made.id);
  });

  it("weigert een tweede, laat het eerste ongemoeid bij nogmaals registreren, en kent geen project dat niet bestaat", async () => {
    const backend = demo(true);
    const first = await backend.projects.create(project("Mijn agent"));
    await backend.brains.register(first.id, { kind: "personal" });
    await backend.brains.register(first.id, { kind: "personal" });
    const other = await backend.projects.create(project("Ander"));
    expect(await backend.brains.register(other.id, { kind: "personal" }).catch((error: unknown) => error)).toMatchObject({ code: "personal_exists" });
    expect((await backend.brains.list()).filter((brain) => brain.status.kind === "personal")).toHaveLength(1);
    expect(await demo(true).brains.register("p-bestaat-niet", { kind: "personal" }).catch((error: unknown) => error)).toMatchObject({ code: "workspace_not_found" });
  });
});
