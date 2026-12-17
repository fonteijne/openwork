import { BackendError } from "../types";

/** The home folder at the start of a path, on macOS, Linux and Windows. */
const HOME_RE = /^(\/Users\/[^/]+|\/home\/[^/]+|[A-Za-z]:\\Users\\[^\\]+)/;

/**
 * Where Mijn agent's folder goes (the first start; every project is a folder inside it): the BonzaiWork folder
 * the person's projects already live in, else the BonzaiWork folder in their home folder. The server does not
 * expand `~`, so the result is always absolute. There is no setting for it any more (A20).
 *
 * The home folder comes from a project that already exists, and for the first start (a server with
 * no project at all) from the desktop shell. Nothing else knows it: a server reached from a browser
 * says `folder_required`.
 */
export async function resolveDefaultFolder(input: {
  /** The folders of the projects the server lists. */
  known: readonly string[];
  /** The home folder of the computer the desktop app runs on; null outside the desktop app. */
  desktopHome: () => Promise<string | null>;
}): Promise<string> {
  const shared = input.known.map((path) => /^(.*[\\/]BonzaiWork)[\\/][^\\/]+[\\/]?$/.exec(path)?.[1]).find(Boolean);
  if (shared) return shared;
  const home = input.known.map((path) => HOME_RE.exec(path)?.[1]).find(Boolean) ?? (await input.desktopHome());
  if (home) return `${home}${home.includes("\\") ? "\\" : "/"}BonzaiWork`;
  throw new BackendError("folder_required", "Choose a folder for your agent.", 400);
}
