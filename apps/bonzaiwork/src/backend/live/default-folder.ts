import { BackendError } from "../types";

/** The home folder at the start of a path, on macOS, Linux and Windows. */
const HOME_RE = /^(\/Users\/[^/]+|\/home\/[^/]+|[A-Za-z]:\\Users\\[^\\]+)/;

/**
 * Where Mijn agent's folder goes (the first start; every project is a folder inside it): the person's own preference, else the BonzaiWork folder their
 * projects already live in, else the BonzaiWork folder in their home folder. The server does not
 * expand `~`, so the result is always absolute.
 *
 * The home folder comes from a project that already exists, and for the first start (a server with
 * no project at all) from the desktop shell. Nothing else knows it: a server reached from a browser
 * says `folder_required`.
 */
export async function resolveDefaultFolder(input: {
  /** The folder the person set in the settings (may start with `~`). */
  stored: string | null | undefined;
  /** The folders of the projects the server lists. */
  known: readonly string[];
  /** The home folder of the computer the desktop app runs on; null outside the desktop app. */
  desktopHome: () => Promise<string | null>;
}): Promise<string> {
  const stored = input.stored?.trim();
  if (stored && !stored.startsWith("~")) return stored.replace(/[\\/]+$/, "");
  const shared = input.known.map((path) => /^(.*[\\/]BonzaiWork)[\\/][^\\/]+[\\/]?$/.exec(path)?.[1]).find(Boolean);
  if (shared && !stored) return shared;
  const home = input.known.map((path) => HOME_RE.exec(path)?.[1]).find(Boolean) ?? (await input.desktopHome());
  if (home) return `${home}${home.includes("\\") ? "\\" : "/"}${stored ? stored.replace(/^~[\\/]?/, "") : "BonzaiWork"}`;
  throw new BackendError("folder_required", "Kies een map voor je agent of stel een standaardmap in bij Instellingen.", 400);
}
