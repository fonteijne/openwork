import { realpathSync } from "node:fs";
import { posix, win32 } from "node:path";

import type { BrainsHost, SessionActivity } from "./server-hooks.ts";

/**
 * A turn belongs to the brain whose folder holds the chat's workspace (delen-op-verzoek §3a, fase 2):
 * the workspace itself when it is a brain, else the nearest brain above it. A workspace in a brain's
 * folder (a werkmap such as `<persoonlijk brein>/10 Projects/Alfa`) is activity of that brain: its
 * chats count in "every chat quiet", and its turns are recorded there under the chat's title.
 *
 * The host sends each turn once, for the workspace of the chat's home folder (downstream-hooks.ts).
 */
export type Folder = { id: string; path: string };

/** The chats of one quiet moment: the brain (or the workspace outside any brain), the last chat and every chat that ran. */
export type QuietTurn = { scope: string; chatId: string; sessions: ReadonlySet<string> };

type ActivityHost = Pick<BrainsHost, "workspaces" | "runningSessions">;

function pathApi(platform: NodeJS.Platform) {
  return platform === "win32" ? win32 : posix;
}

/**
 * One folder, written one way, so two ways of writing it compare equal (`samePath` in
 * server-hooks.ts, `folderContains` here). On Windows the app may build `C:\\Users\\x\\BonzaiWork/Sales`
 * while the server keeps backslashes, and case does not matter there (docs/bonzaiwork/windows.md).
 */
export function comparablePath(path: string, platform: NodeJS.Platform): string {
  if (platform !== "win32") return posix.resolve(path);
  return win32.resolve(path.replace(/\//g, "\\")).toLowerCase();
}

/** Whether `child` is `parent` or lies somewhere inside it. A sibling that starts with the same name is not inside. */
export function folderContains(parent: string, child: string, platform: NodeJS.Platform): boolean {
  const api = pathApi(platform);
  const inside = api.relative(comparablePath(parent, platform), comparablePath(child, platform));
  return inside === "" || (inside !== ".." && !inside.startsWith(`..${api.sep}`) && !api.isAbsolute(inside));
}

/**
 * The brain whose folder holds the workspace: itself when it is a brain, else the nearest one above
 * it; null when none does. `real` gives a folder's real path (links resolved) when it is known.
 */
export function containingBrain(workspace: Folder, brains: readonly Folder[], platform: NodeJS.Platform, real: (path: string) => string = (path) => path): string | null {
  if (brains.some((brain) => brain.id === workspace.id)) return workspace.id;
  const folder = real(workspace.path);
  let nearest: { id: string; length: number } | null = null;
  for (const brain of brains) {
    const root = comparablePath(real(brain.path), platform);
    if (!folderContains(root, folder, platform)) continue;
    if (!nearest || root.length > nearest.length) nearest = { id: brain.id, length: root.length };
  }
  return nearest?.id ?? null;
}

export type BrainActivityOptions = {
  host: () => ActivityHost | null;
  /** Every brain that is active now, by its workspace id and folder. */
  brains: () => Folder[];
  platform: NodeJS.Platform;
  quietMs: number;
  /** How long a turn announced by the pull may take to show up as running in the engine. */
  announcedGraceMs: number;
  /** Whether a workspace's turns matter at all; `brain` is the brain that holds it. */
  tracked: (workspaceId: string, brain: string | null) => boolean;
  /** Every chat in the scope is quiet, also in the engine, and stayed so for `quietMs`. */
  quiet: (turn: QuietTurn) => Promise<void>;
};

/**
 * When the quiet moment came but the engine still says something runs in the scope (a chat the
 * events missed, or one whose home it cannot read), it is asked again after this many `quietMs`
 * (a minute): a long turn is normal, so it asks rarely.
 */
const BUSY_RECHECK_QUIET_PERIODS = 4;

export function createBrainActivity(options: BrainActivityOptions) {
  const { platform } = options;
  /** Running chats per workspace, as the events and the pull tell. */
  const running = new Map<string, Set<string>>();
  /** Per scope: every chat that ran since its last quiet moment. */
  const turns = new Map<string, Set<string>>();
  const lastChat = new Map<string, string>();
  /** Turns the pull announced that no event has confirmed yet, with the time of the pull. */
  const announced = new Map<string, number>();
  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  /**
   * Real paths (links resolved) of the workspace and brain folders, looked up when first asked: a
   * workspace made a moment ago in a brain behind a link belongs to it from its first turn. A
   * folder that cannot be resolved (yet) is not kept. `refresh` forgets them all.
   */
  const real = new Map<string, string>();
  function realOf(path: string): string {
    const known = real.get(path);
    if (known !== undefined) return known;
    try {
      const resolved = realpathSync(path);
      real.set(path, resolved);
      return resolved;
    } catch {
      return path;
    }
  }

  function brainOf(workspaceId: string): string | null {
    const brains = options.brains();
    if (brains.some((brain) => brain.id === workspaceId)) return workspaceId;
    const workspace = options.host()?.workspaces().find((entry) => entry.id === workspaceId);
    return workspace ? containingBrain(workspace, brains, platform, realOf) : null;
  }

  /** The brain that holds the workspace, or the workspace itself when no brain does. */
  const scopeOf = (workspaceId: string) => brainOf(workspaceId) ?? workspaceId;

  /** The workspaces whose chats count for a scope: the brain's own and every one in its folder. */
  function members(scope: string): string[] {
    const ids = new Set([scope, ...(options.host()?.workspaces().map((workspace) => workspace.id) ?? []), ...running.keys()]);
    return [...ids].filter((id) => id === scope || scopeOf(id) === scope);
  }

  const setOf = <K>(map: Map<K, Set<string>>, key: K): Set<string> => {
    const existing = map.get(key);
    if (existing) return existing;
    const created = new Set<string>();
    map.set(key, created);
    return created;
  };
  const quietIn = (scope: string) => members(scope).every((id) => !running.get(id)?.size);

  function clearTimer(scope: string): void {
    const timer = timers.get(scope);
    if (timer) { clearTimeout(timer); timers.delete(scope); }
  }

  function quietSoon(scope: string, delay = options.quietMs): void {
    const timer = setTimeout(() => {
      timers.delete(scope);
      void finish(scope);
    }, delay);
    timer.unref?.();
    timers.set(scope, timer);
  }

  /**
   * What the engine says runs in the scope's workspaces; null when no workspace can say. Every
   * workspace is asked at once: the host answers questions made together with one engine request.
   */
  async function engineRunning(scope: string): Promise<string[] | null> {
    const host = options.host();
    if (!host) return null;
    const answers = await Promise.all(members(scope).map((id) => host.runningSessions(id)));
    const known = answers.filter((live) => live !== null);
    return known.length ? [...new Set(known.flat())] : null;
  }

  async function finish(scope: string): Promise<void> {
    if (!lastChat.has(scope)) return;
    // The engine may know of a run the event stream missed. It may also never send an event for
    // it (a chat whose home it cannot read), so the scope is looked at again later; the turn
    // keeps its chat until then.
    const live = await engineRunning(scope);
    // Meanwhile a chat may have started (or ended, with a quiet moment of its own on the way):
    // that later quiet moment records this turn with its own.
    if (timers.has(scope) || !quietIn(scope)) return;
    if (live?.length) {
      quietSoon(scope, BUSY_RECHECK_QUIET_PERIODS * options.quietMs);
      return;
    }
    // Taken now, after the question: what is recorded is the turn that is quiet now.
    const chatId = lastChat.get(scope);
    if (!chatId) return;
    const sessions = turns.get(scope) ?? new Set<string>();
    turns.delete(scope);
    lastChat.delete(scope);
    await options.quiet({ scope, chatId, sessions });
  }

  /**
   * An idle event can be missed (the engine restarted, the feed reconnects without replay): ask the
   * engine which chats really run, so a brain never stays "running" for good (review #5). Only ids
   * known before the question can go: a chat that starts while it is asked stays.
   */
  async function prune(workspaceId: string): Promise<void> {
    const set = running.get(workspaceId);
    if (!set?.size) return;
    // A turn the pull just announced may not run in the engine yet: it is not over before it began.
    const since = Date.now() - options.announcedGraceMs;
    const asked = [...set].filter((id) => (announced.get(id) ?? 0) < since);
    if (!asked.length) return;
    const live = await options.host()?.runningSessions(workspaceId);
    if (!live) return;
    const gone = asked.filter((id) => !live.includes(id));
    if (!gone.length) return;
    for (const id of gone) { set.delete(id); announced.delete(id); }
    const scope = scopeOf(workspaceId);
    // Its turn ended unheard: recorded like any other.
    const latest = gone.at(-1);
    if (latest) lastChat.set(scope, latest);
    if (quietIn(scope) && !timers.has(scope)) quietSoon(scope);
  }

  return {
    brainOf,
    onActivity(activity: SessionActivity): void {
      const brain = brainOf(activity.workspaceId);
      if (!options.tracked(activity.workspaceId, brain)) return;
      const scope = brain ?? activity.workspaceId;
      const set = setOf(running, activity.workspaceId);
      clearTimer(scope);
      announced.delete(activity.sessionId);
      setOf(turns, scope).add(activity.sessionId);
      if (activity.state === "running") {
        set.add(activity.sessionId);
        return;
      }
      set.delete(activity.sessionId);
      lastChat.set(scope, activity.sessionId);
      if (quietIn(scope)) { quietSoon(scope); return; }
      for (const id of members(scope)) void prune(id).catch(() => undefined);
    },
    /**
     * The pull comes right before a turn: the turn counts as running from here, so that when its
     * events are missed after all, the periodic check (prune) still records it.
     */
    announce(workspaceId: string, sessionId: string): void {
      const set = setOf(running, workspaceId);
      if (set.has(sessionId)) return;
      set.add(sessionId);
      setOf(turns, scopeOf(workspaceId)).add(sessionId);
      announced.set(sessionId, Date.now());
    },
    async pruneAll(): Promise<void> {
      await Promise.all([...running.keys()].map((id) => prune(id).catch(() => undefined)));
    },
    /** A chat runs in the brain's own workspace or in one in its folder. */
    writing: (scope: string): boolean => !quietIn(scope),
    anyRunning: (): boolean => [...running.values()].some((set) => set.size > 0),
    /** Every chat that runs now, wherever. */
    liveSessions: (): string[] => [...running.values()].flatMap((set) => [...set]),
    sessionsIn: (workspaceId: string): readonly string[] => [...(running.get(workspaceId) ?? [])],
    /** A scope whose chats went quiet but whose turn is not recorded yet. */
    quietPending: (): boolean => timers.size > 0,
    engineRunning,
    /** Forgets the real paths: a link that changed, or a folder that went, is looked up afresh. */
    refresh(): void {
      real.clear();
    },
    stop(): void {
      for (const timer of timers.values()) clearTimeout(timer);
      timers.clear();
    },
  };
}

export type BrainActivity = ReturnType<typeof createBrainActivity>;
