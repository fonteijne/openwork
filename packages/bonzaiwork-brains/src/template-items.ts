/**
 * The two PARACODE starters BonzaiWork bakes in as copies (brein-harnas-plan fase 4 PR B): the shared project
 * brain (`templates/project-brain/`) and the personal brain of Mijn agent (`templates/personal-brain/`). A brain
 * never updates itself from its starter; the verouderd-kaart compares the files below with the baked copy and
 * lets the user decide per file.
 */
export type BrainTemplateTarget = "project-brain" | "personal-brain";

/** One pulled commit of a starter: when, and the fingerprint of every template file in it. */
export type TemplateVersion = { commit: string; pulledOn: string; files: Record<string, string> };
export type TemplateVersions = Partial<Record<BrainTemplateTarget, TemplateVersion[]>>;

/**
 * The files the starter governs: workflows and validator, the Registry, the note templates and the routers.
 * Not the person's own files (`SOUL.md`, `USER.md`, `taken.md`, `inbox.md`), not the content folders, not the
 * repository's housekeeping (`README.md`, `.gitignore`, CI).
 */
export function isTemplateItem(path: string): boolean {
  return path.startsWith("HARNESS/") || path.startsWith("_system/templates/") || path === "_system/Registry.md"
    || path === "AGENTS.md" || path === "ARCHITECTURE.md" || path === "CLAUDE.md";
}
