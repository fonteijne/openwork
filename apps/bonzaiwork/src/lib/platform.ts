/**
 * Which keyboard the person has. `navigator.platform` is deprecated and wrong on an iPad with a
 * desktop user agent, so `userAgentData` comes first and the user agent string last.
 */
function detectMac(): boolean {
  if (typeof navigator === "undefined") return false;
  const data: unknown = Reflect.get(navigator, "userAgentData");
  const platform: unknown = typeof data === "object" && data !== null ? Reflect.get(data, "platform") : null;
  const name = typeof platform === "string" && platform ? platform : navigator.platform || navigator.userAgent;
  return /Mac|iPhone|iPad|iPod/i.test(name);
}

export const isMac: boolean = detectMac();

function detectWindows(): boolean {
  if (typeof navigator === "undefined") return false;
  const data: unknown = Reflect.get(navigator, "userAgentData");
  const platform: unknown = typeof data === "object" && data !== null ? Reflect.get(data, "platform") : null;
  const name = typeof platform === "string" && platform ? platform : navigator.platform || navigator.userAgent;
  return /Win/i.test(name);
}

/** The system's file manager, so a button can name it: Finder, Verkenner (Explorer) or the Linux one. */
export const fileManager: "finder" | "explorer" | "files" = isMac ? "finder" : detectWindows() ? "explorer" : "files";

/** The modifier shown in chords: ⌘ on Apple keyboards, Ctrl elsewhere (brief §4). */
export const MOD: string = isMac ? "⌘" : "Ctrl";
export const SHIFT: string = isMac ? "⇧" : "Shift";

/** "⌘⇧N" on a Mac, "Ctrl+Shift+N" elsewhere. */
export function chordLabel(key: string, options: { shift?: boolean } = {}): string {
  const parts = [MOD, ...(options.shift ? [SHIFT] : []), key];
  return isMac ? parts.join("") : parts.join("+");
}

/**
 * Whether the system draws its own window buttons at the right of the window bar: the desktop shell on Windows and
 * Linux marks <html> with its platform. The Gateway pill then takes the left end of the bar (ui-v3 V3-15); on
 * macOS and in a browser it sits at the right.
 */
export function windowButtonsOnRight(): boolean {
  if (typeof document === "undefined") return false;
  const root = document.documentElement.classList;
  return root.contains("openwork-electron") && (root.contains("openwork-platform-windows") || root.contains("openwork-platform-linux"));
}
