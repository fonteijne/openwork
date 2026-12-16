import { basename } from "node:path";

import { PROJECTS_FOLDER } from "@bonzaiwork/policy";

import { LAYER_ID } from "./context-layer.ts";
import type { Author, BrainHistoryEntry, BrainSync, HistoryEntry } from "./sync.ts";
import { teamActionError, type TeamAction, type TeamActionResult } from "./team-action.ts";
import { normalPath } from "./trust.ts";

/**
 * Delen op verzoek, fase 6: the two histories of a project (H1), whose line is the user's own (U1), restoring one note
 * in the shared layer (H3, A3), and which workspaces are projects (for Vandaag). The routes in `server-hooks.ts` only
 * connect these.
 */

/** What a route answers: the body and its status (an error is `{code, message}`, as `failure` in server-hooks.ts). */
export type RouteAnswer = { status: number; body: Record<string, unknown> };

const error = (status: number, code: string, message: string): RouteAnswer => ({ status, body: { code, message } });

/** A project: a workspace whose folder sits directly in `<personal>/10 Projects/`, with or without a shared layer. */
export type ProjectEntry = { id: string; name: string; /** "10 Projects/<map>", relative to the personal brain. */ folder: string; shared: boolean };

/**
 * Every project, with the same check as "Gedeelde laag toevoegen" (`addShared`): an id a layer may have (`LAYER_ID`),
 * and a folder directly in the personal brain's `10 Projects` (`inProjects`; without a personal brain, none is).
 */
export function projectsOf(workspaces: ReadonlyArray<{ id: string; path: string }>, inProjects: (path: string) => boolean, shared: (id: string) => boolean): ProjectEntry[] {
  return workspaces.filter((workspace) => LAYER_ID.test(workspace.id) && inProjects(workspace.path)).map((workspace) => {
    const name = basename(workspace.path);
    return { id: workspace.id, name, folder: `${PROJECTS_FOLDER}/${name}`, shared: shared(workspace.id) };
  });
}

/** Whose line it is (U1): the commit's e-mail is the set author's, without case; without a set author never. The e-mail stays here. */
export function withMine(entries: ReadonlyArray<HistoryEntry & { email: string }>, author: Author | null): BrainHistoryEntry[] {
  const own = author?.email.trim().toLowerCase() || null;
  return entries.map(({ email, ...entry }) => ({ ...entry, mine: own !== null && email.trim().toLowerCase() === own }));
}

/**
 * `GET /bonzaiwork/brains/:workspaceId/history?layer=own|shared` (H1).
 * - The personal brain's id: its history, as before; `layer` does nothing (the page of Mijn agent).
 * - A project (`project` is its folder in the personal brain, or null when it has none there): `own` is the personal
 *   brain's history under that folder, with only its files (`409 personal_missing` without a personal brain); `shared`,
 *   the default, is the clone (`409 not_shared` without a layer).
 * - Anything else: `404 brain_not_found`. A `layer` that is neither: `400 invalid_layer`.
 */
export async function brainHistory(input: {
  workspaceId: string;
  layer: string | null;
  personal: BrainSync | null;
  shared: BrainSync | null;
  /** "10 Projects/<map>" when the workspace is a project folder (`projectsOf`), else null. */
  project: string | null;
  author: Author | null;
}): Promise<RouteAnswer> {
  const { personal, shared, project } = input;
  if (input.layer !== null && input.layer !== "own" && input.layer !== "shared") return error(400, "invalid_layer", "Use layer=own or layer=shared.");
  if (personal && personal.snapshot.id === input.workspaceId) return { status: 200, body: { entries: withMine(await personal.history(), input.author) } };
  if (!shared && !project) return error(404, "brain_not_found", "This project is not a brain.");
  if (input.layer === "own") {
    if (!personal) return error(409, "personal_missing", "There is no personal brain yet.");
    if (!project) return error(404, "brain_not_found", "This project has no folder in the personal brain.");
    return { status: 200, body: { entries: withMine(await personal.history(30, `${project}/`), input.author) } };
  }
  if (!shared) return error(409, "not_shared", "This project has no shared layer.");
  return { status: 200, body: { entries: withMine(await shared.history(), input.author) } };
}

/**
 * `POST /bonzaiwork/brains/:workspaceId/shared/restore` with `{commit, path, seen}` (H3, A3): one note of the shared
 * layer back to its version before `commit`, as an action without a card ("Notitie teruggezet"). The old version comes
 * from the team's history (`teamVersion`), never from the request; it goes only when the team's text is still what it
 * was at the check, so a colleague who changed the note after `seen`, or pushes after the check, stops it
 * (`409 note_changed`). `commit` must be a change with one parent that changed this note, else `404 commit_not_found`
 * (M5); is the team's note, brought up to date, already as it was then, `409 nothing_to_restore`. Never a whole change, never removing a file.
 * `200 {commit}`, or the error codes of an action. The layer is brought up to date once, by `share` (`shareToTeam`):
 * what a colleague sent before that is in the text `apply` compares.
 */
export async function restoreSharedNote(input: {
  layer(): BrainSync | null;
  share(action: TeamAction): Promise<TeamActionResult>;
}, body: Record<string, unknown> | null): Promise<RouteAnswer> {
  const field = (key: string): string | null => {
    const value = body?.[key];
    return typeof value === "string" && value.trim() ? value.trim() : null;
  };
  const commit = field("commit");
  const path = typeof body?.path === "string" && body.path ? body.path : null;
  const seen = field("seen");
  if (!commit || !path || !seen) return error(400, "invalid_body", "Give commit, path and seen.");
  const layer = input.layer();
  if (!layer) return error(409, "not_shared", "This project has no shared layer.");
  // A path that is no path in its one form is no note of the team; the rule of sharing says the rest (`shareToTeam`).
  if (!normalPath(path)) return error(409, "refused_path", "This path cannot be restored in the shared layer.");
  const version = await layer.teamVersion(commit, path, seen);
  switch (version.state) {
    case "commit_not_found": return error(404, "commit_not_found", "This commit is not in the shared layer's history.");
    case "changed": return error(409, "note_changed", "The note changed after what was seen.");
    case "would_remove": return error(409, "would_remove", "There is no version before this commit; restoring never removes a note.");
    case "too_large": return error(409, "refused_too_large", "That version is too large to share.");
    case "not_a_note": return error(409, "refused", "That version is no note that can be shared.");
    case "unreadable": return error(502, "share_failed", "The shared layer cannot be read now.");
    case "found": break;
  }
  const { text, current, there } = version;
  // Decided on the team's text after bringing the layer up to date, where the action is applied (N3).
  const found = { already: false };
  const result = await input.share({
    kind: "note_restored",
    path,
    // Only on the text that was checked: anything else is a change by someone after the check.
    apply: (now) => {
      found.already = now === text;
      return !found.already && (there ? current !== null && now === current : now === null) ? text : null;
    },
  });
  if (result.ok) return { status: 200, body: { commit: result.commit } };
  if (found.already && result.reason === "changed") return error(409, "nothing_to_restore", "The note is already as it was before this commit.");
  const failed = teamActionError(result, "note_changed");
  return error(failed.status, failed.code, `Not restored: ${result.reason}.`);
}
