/**
 * The folder of a project in `10 Projects/` (delen-op-verzoek fase 3, contract B3).
 * One rule, the same on every platform: a vault travels between systems.
 */

export const PROJECT_FOLDER_NAME_MAX = 80;

export type ProjectFolderName = { ok: true; folderName: string } | { ok: false; reason: "invalid" | "too_long" };

// Path separators and Windows-forbidden characters, plus `# ^ [ ]` (they break wikilinks in
// Obsidian and in the template's validator) and control characters. A run becomes one hyphen.
const UNSAFE_RUN = /[\\/:*?"<>|#^[\]\u0000-\u001F\u007F]+/gu;
const WHITESPACE_RUN = /\s+/gu;
const EDGE_DOTS_AND_SPACES = /^[. ]+|[. ]+$/gu;
// Names Windows reserves, tested on the part before the first dot without the spaces around it:
// `nul.txt` and `con .txt` are reserved too.
const RESERVED = /^(con|prn|aux|nul|conin\$|conout\$|com[0-9¹²³]|lpt[0-9¹²³])$/iu;
// A folder needs something to see: a name of only invisible characters (U+200B, U+0085) or
// punctuation is no name.
const LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;

/** The folder of a project in `10 Projects/` (delen-op-verzoek fase 3, contract B3). The same on every platform. */
export function projectFolderName(name: string): ProjectFolderName {
  let value = name.normalize("NFC").replace(UNSAFE_RUN, "-").replace(WHITESPACE_RUN, " ").trim();
  // Repeat: removing a dot can expose a space and the other way around.
  for (let previous = ""; previous !== value;) {
    previous = value;
    value = value.replace(EDGE_DOTS_AND_SPACES, "");
  }
  if (!LETTER_OR_DIGIT.test(value) || RESERVED.test((value.split(".")[0] ?? "").trim())) return { ok: false, reason: "invalid" };
  // Code points, not UTF-16 units. Never shortened: that could silently hit another folder.
  if (Array.from(value).length > PROJECT_FOLDER_NAME_MAX) return { ok: false, reason: "too_long" };
  return { ok: true, folderName: value };
}

/** Two folder names are one folder: NFC and lower case (macOS, Windows, the template's validator). */
export function sameFolderName(a: string, b: string): boolean {
  return a.normalize("NFC").toLowerCase() === b.normalize("NFC").toLowerCase();
}
