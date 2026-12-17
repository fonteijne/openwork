import { SHARED_FOLDER } from "@bonzaiwork/policy";

/**
 * One whole sentence per code of the server (fase 7, B1.3): the server says what went wrong with a code, and
 * the app picks its own sentence here. The server's own sentence only shows behind "Technical details". Same
 * rules as src/copy.ts: English, plain words and never git (C3), what happened plus what to do next (C6).
 *
 * `TEAM_KNOWLEDGE` is the one word for the knowledge of a team that a project receives (besluit C4): change it
 * here and every sentence follows.
 */
export const TEAM_KNOWLEDGE = "team knowledge";
/** The word at the start of a sentence or as a title. */
export const TEAM_KNOWLEDGE_TITLE = `${TEAM_KNOWLEDGE.charAt(0).toUpperCase()}${TEAM_KNOWLEDGE.slice(1)}`;

const ACCESS_LOCKED = "Your access to your team's server is locked on this computer. Ask your administrator to unlock your access.";
const MISSING_PART = "This computer is missing a component Bonzai needs to reach your team's server. Ask your administrator for help.";

export const problemCopy = {
  /**
   * Testing a link (`check-remote`): `problem` of the answer, or `link` when it is no link at all. `blocked`
   * says who can change it; those show in neutral ink with a lock, not in red (DESIGN.md C5, P4).
   */
  link: {
    sentences: {
      link: "Paste the link you received from your administrator; it starts with https://",
      no_access: "You do not have access to what is at this link. Your administrator can grant you access.",
      key_locked: ACCESS_LOCKED,
      read_only: "You can read what is at this link, but not change it. Your administrator can grant write access.",
      not_found: "There is nothing at this link. Check the link, or ask your administrator for the right one.",
      unreachable: "The server at this link is not reachable. Try again later.",
      offline: "There is no connection. Check that you are online and test the link again.",
      host_changed: "The server at this link identifies itself with a different code than this computer knows. Ask your administrator to check the server; then test the link again.",
      ssh_missing: MISSING_PART,
    } satisfies Record<string, string>,
    /** Problems that are a lock, not a failure. */
    blocked: ["no_access", "key_locked", "read_only", "host_changed"] as readonly string[],
    general: "Could not test the link. Try again.",
  },

  /** Why adding or setting up the team knowledge failed (a job's `problem`): one verb, adding, everywhere (C2). */
  fetch: {
    sentences: {
      offline: "There is no connection. Check that you are online and try again.",
      unreachable: "Your team's server is not reachable. Try again later.",
      not_a_brain: `There is no ${TEAM_KNOWLEDGE} at this link. Paste the link you received from your administrator.`,
      not_found: "There is nothing at this link anymore. Choose another link.",
      no_access: "You do not have access to what is at this link. Ask your administrator to grant you access.",
      key_locked: ACCESS_LOCKED,
      /** An empty place that refuses what Bonzai sets up there (A14). */
      read_only: "Your team does not let Bonzai write at this link; ask your administrator for write access.",
      host_unknown: "Bonzai does not recognize the server at this link yet. Test the link again, and trust the server only if your administrator says it is the right one.",
      host_changed: "Your team's server identifies itself with a different code than Bonzai knows. Ask your administrator to check the server.",
      rejected: "Someone else just changed something for your team. Try again shortly.",
      ssh_missing: MISSING_PART,
      cancelled: `Adding stopped: the ${TEAM_KNOWLEDGE} or project was removed in the meantime.`,
      /** The server restarted halfway (`job_not_found`): its job is gone. */
      interrupted: "Adding was interrupted. Try again.",
    } satisfies Record<string, string>,
    general: "Could not add it. Try again.",
  },

  /**
   * What stops the team knowledge of a project, or My agent (a status's `problem`). The card's title says that
   * it stopped; these say why and what to do.
   */
  status: {
    sentences: {
      host_changed: "The server identifies itself with a different code than Bonzai knows. Ask your administrator to check the server; nothing will be updated until then.",
      host_unknown: "Bonzai no longer recognizes your team's server on this computer. Ask your administrator if it is the right one; nothing will be updated until then.",
      /** Usually someone else was first; it can also last (the server keeps refusing): then the administrator helps. */
      rejected: "The change was just refused, usually because someone else changed something at the same time. Try again; if it keeps failing, ask your administrator for help.",
      config_changed: "The settings were changed outside Bonzai. Restore them to put them back; your notes will stay.",
      remote_changed: "This folder points to a different place than where it came from. Restore it to put the place back; your notes will stay.",
      branch_changed: "This folder is on a different version than your team. Restore it to put it back; your notes will stay.",
      history_rewritten: "Your team's history was changed outside Bonzai. Nothing was sent; ask your administrator what happened.",
      no_access: "You no longer have access through this link. Ask your administrator to grant you access.",
      key_locked: ACCESS_LOCKED,
      not_found: "There is nothing at this link anymore. Ask your administrator where it went.",
      read_only: "You can read through this link but not change anything. Ask your administrator for write access.",
      unreachable: "The server is not reachable. Updating will continue automatically when it is back.",
      offline: "There is no connection. Updating will continue automatically when you are online again.",
      ssh_missing: MISSING_PART,
    } satisfies Record<string, string>,
    general: "Could not update it. Try again.",
  },

  statusWithData: {
    secret: (notes: readonly string[]) =>
      notes.length === 1
        ? `Not shared: ${notes[0]} contains something that looks like a password or access code. Ask your agent to remove it.`
        : `Not shared: ${notes.length} notes contain something that looks like a password or access code. Ask your agent to remove it.`,
    /** The same in My agent, which shares with nobody: it keeps its notes in your own files (review-c 4). */
    secretOwn: (notes: readonly string[]) =>
      notes.length === 1
        ? `Not saved in your own files: ${notes[0]} contains something that looks like a password or access code. Ask your agent to remove it.`
        : `Not saved in your own files: ${notes.length} notes contain something that looks like a password or access code. Ask your agent to remove it.`,
    merge_unfinished: (count: number) =>
      `${count === 1 ? "There are still two versions in 1 note" : `There are still two versions in ${count} notes`}. Ask your agent to try again, or combine them yourself.`,
    local_changes: (note: string) => `Update waiting: ${note} was changed here, but cannot be included. Undo the change or save the file somewhere else.`,
    not_a_file: (note: string) => `Update waiting: ${note} is no longer a regular note. Make it a regular note again and try again.`,
    incoming_refused: (note: string) => `Update stopped: ${note} came from another device, and Bonzai will not take it over. Nothing was lost. Restore your own files to the earlier state and try again.`,
    incoming_too_large: (note: string) => `Update stopped: ${note} came from another device and is too large. Nothing was lost. Restore your own files to the earlier state and try again.`,
    incoming_over_local: (note: string) => `Update waiting: ${note} is arriving where something else already exists here. Nothing was overwritten. Move what is here and try again.`,
    keep_failed: "Update waiting: Bonzai could not save what you changed in the team's folder among your own files. Nothing was removed. Try again; if it keeps failing, ask your administrator.",
    /** Too many files, or (`keep_too_much_size`) too much at once: the server's data says which (`found`, `limit`). */
    keep_too_much: (files: number, limit: number) =>
      `Update waiting: more changed in the team's folder than Bonzai can save at once (${files} files, at most ${limit}). Nothing was removed. Copy what you want to keep to your own files, remove the ${TEAM_KNOWLEDGE} and add it again.`,
    keep_too_much_size: (size: string, limit: string) =>
      `Update waiting: more changed in the team's folder than Bonzai can save at once (${size}, at most ${limit}). Nothing was removed. Copy what you want to keep to your own files, remove the ${TEAM_KNOWLEDGE} and add it again.`,
    keep_unsafe_name: (note: string) => `Update waiting: ${note} in the team's folder has a name Bonzai cannot safely save. Give it another name or remove it, then try again.`,
    keep_folder_in_place: (note: string) => `Update waiting: a folder is in the team's folder where ${note} should be. Move that folder to your own files and try again.`,
  },

  /** Advice that blocks nothing (a status's `notices`). A folder with kept copies has its own button to open it. */
  notices: {
    kept_copies: "Anything that could not be shared is saved in your own files, only on this computer.",
    kept_shared: `What you changed in the team's folder is saved in your own files. ${TEAM_KNOWLEDGE_TITLE} is back to what your team shares.`,
    not_restored: "Bonzai did not restore this file: it is not a regular note, or it belongs to your agent itself. It stays as it is.",
    not_reverted: "Bonzai did not undo this change: it also affected something that is not a regular note. Put the notes back one at a time.",
    revert_conflict: "This change cannot simply be undone: the same notes were changed again afterwards. Put the notes back one at a time.",
  },

  /**
   * A file of the server's own it could not (wholly) read at its start (`storage` of the brains list, G82, G89): per
   * code a title and one sentence with what to do now, per file. `lost` is said at the first start, not on For you.
   */
  storage: {
    titles: {
      restored: `My agent and your ${TEAM_KNOWLEDGE} were restored`,
      kept_aside: {
        "shares.json": "Open sharing proposals are gone",
        "proposals.json": "Open preference proposals are gone",
      },
      not_saved: "Changes are not saved",
    },
    restored: `Bonzai could not read which ${TEAM_KNOWLEDGE} each project uses or how My agent is set up, and is using the last good version now. Nothing was lost.`,
    kept_aside: {
      "shares.json": "They could not be read anymore. If you still want to share something, ask your agent again.",
      "proposals.json": "They could not be read anymore. Your preferences are still there.",
    },
    not_saved: {
      "brains.json": `Bonzai cannot save which ${TEAM_KNOWLEDGE} each project uses or how My agent is set up right now. Anything you change in your ${TEAM_KNOWLEDGE} or My agent now will be lost. Restart the app. If this message stays, ask your administrator for help.`,
      "shares.json": "Bonzai cannot save sharing proposals right now. Anything you decide now will be lost. Restart the app. If this message stays, ask your administrator for help.",
      "proposals.json": "Bonzai cannot save preference proposals right now. Anything you decide now will be lost. Restart the app. If this message stays, ask your administrator for help.",
    },
    /** At the first start, after `lost`: only the state, in two sentences (P1); the form below is the way on. */
    lost: `Bonzai could not read your ${TEAM_KNOWLEDGE} and My agent settings. Your folders and notes are still there.`,
  },

  /** Why the team knowledge is not (wholly) in the project (a brain's `link.blockedBy`, A29). */
  linkBlocked: {
    link_taken: `A personal folder named ${SHARED_FOLDER} already exists in this project. Give that folder another name; then ${TEAM_KNOWLEDGE} will be added.`,
    config_invalid: `This project's settings cannot be read, so your team's skills and agreements are not being used yet. Ask your agent to restore this project's settings.`,
  },
} as const;
