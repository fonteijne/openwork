import { rec, str } from "~/backend/live/read";

/**
 * The name macOS shows for the app: the bold menu-bar name, About/Hide/Quit and the window title.
 * Upstream's shell names the app "OpenWork" once it is ready (apps/desktop/electron/main.mjs,
 * whenReady); its own branding command `__applyBrandAppName` (OpenWork's org branding uses it too)
 * renames it afterwards. After "ready" Electron has fixed the keychain item ("OpenWork Safe Storage"),
 * so the stored LiteLLM keys stay readable. Only on macOS: on Windows the same command rewrites
 * Start-menu shortcuts. Never throws: without the bridge (browser demo) or on any failure the shell
 * keeps upstream's name.
 */
export async function applyNativeAppName(name: string, shell: unknown = Reflect.get(globalThis, "__OPENWORK_ELECTRON__")): Promise<void> {
  try {
    const bridge = rec(shell);
    const invoke = bridge?.invokeDesktop;
    if (typeof invoke !== "function" || str(bridge?.meta, "platform") !== "darwin") return;
    await Promise.resolve(Reflect.apply(invoke, undefined, ["__applyBrandAppName", name]));
  } catch {
    // The shell keeps upstream's name; nothing depends on it.
  }
}
