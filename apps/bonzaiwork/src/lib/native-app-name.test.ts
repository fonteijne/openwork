import { afterEach, describe, expect, it, vi } from "vitest";

import { copy } from "~/copy";

import { applyNativeAppName } from "./native-app-name";

function shell(platform: string, invokeDesktop: (command: string, ...args: unknown[]) => unknown = () => Promise.resolve({ ok: true, appName: "BonzaiWork" })) {
  const invoke = vi.fn(invokeDesktop);
  return { invoke, bridge: { invokeDesktop: invoke, meta: { platform, distribution: null } } };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("applyNativeAppName", () => {
  it("renames the app once through upstream's branding command on macOS", async () => {
    const { invoke, bridge } = shell("darwin");
    await applyNativeAppName(copy.appName, bridge);
    expect(invoke).toHaveBeenCalledTimes(1);
    expect(invoke).toHaveBeenCalledWith("__applyBrandAppName", "BonzaiWork");
  });

  it("reads the preload bridge from the window by default", async () => {
    const { invoke, bridge } = shell("darwin");
    vi.stubGlobal("__OPENWORK_ELECTRON__", bridge);
    await applyNativeAppName("BonzaiWork");
    expect(invoke).toHaveBeenCalledWith("__applyBrandAppName", "BonzaiWork");
  });

  it.each(["linux", "windows"])("leaves the name alone on %s", async (platform) => {
    const { invoke, bridge } = shell(platform);
    await applyNativeAppName("BonzaiWork", bridge);
    expect(invoke).not.toHaveBeenCalled();
  });

  it("does nothing without a bridge (browser demo)", async () => {
    await expect(applyNativeAppName("BonzaiWork")).resolves.toBeUndefined();
    await expect(applyNativeAppName("BonzaiWork", undefined)).resolves.toBeUndefined();
    await expect(applyNativeAppName("BonzaiWork", null)).resolves.toBeUndefined();
    await expect(applyNativeAppName("BonzaiWork", { meta: { platform: "darwin" } })).resolves.toBeUndefined();
  });

  it("does nothing when the bridge does not say which platform it runs on", async () => {
    const invoke = vi.fn();
    await applyNativeAppName("BonzaiWork", { invokeDesktop: invoke });
    expect(invoke).not.toHaveBeenCalled();
  });

  it("swallows a command that throws", async () => {
    const { invoke, bridge } = shell("darwin", () => {
      throw new Error("Electron desktop bridge method is not implemented yet: __applyBrandAppName");
    });
    await expect(applyNativeAppName("BonzaiWork", bridge)).resolves.toBeUndefined();
    expect(invoke).toHaveBeenCalledTimes(1);
  });

  it("swallows a command that rejects", async () => {
    const { invoke, bridge } = shell("darwin", () => Promise.reject(new Error("ipc closed")));
    await expect(applyNativeAppName("BonzaiWork", bridge)).resolves.toBeUndefined();
    expect(invoke).toHaveBeenCalledTimes(1);
  });
});
