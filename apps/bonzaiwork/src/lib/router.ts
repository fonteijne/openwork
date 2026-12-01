import { useSyncExternalStore } from "react";

/**
 * Hash routes: the same build runs on a web server and from file:// in Electron,
 * where history routes would break a reload. Sitemap: docs/bonzaiwork/ui-ux-overhaul.md §3.
 */

/** The old project-settings sections; they keep working as aliases of the new groups (brief §3, S1). */
export type SettingsSection = "general" | "key" | "brain" | "instructions" | "skills" | "commands" | "connections" | "permissions" | "files" | "activity";
export const SETTINGS_SECTIONS: SettingsSection[] = ["general", "key", "brain", "instructions", "skills", "commands", "connections", "permissions", "files", "activity"];

/** Project settings: five groups as a pill strip (UI v2: Project · Agent · Toegang · Brein · Technisch). */
export type SettingsGroup = "project" | "agent" | "toegang" | "brein" | "technisch";
export const SETTINGS_GROUPS: SettingsGroup[] = ["project", "agent", "toegang", "brein", "technisch"];

/** App settings groups (brief §3). */
export type AppSettingsGroup = "toegang" | "weergave" | "agenda" | "agent" | "breinen" | "alle" | "technisch";
export const APP_SETTINGS_GROUPS: AppSettingsGroup[] = ["toegang", "weergave", "agenda", "agent", "breinen", "alle", "technisch"];

/** The tabs of a project page: Sessies · Gesprekken · Bestanden · Updates · Leden · Links · Instellingen. */
export type ProjectTab = "sessions" | "recordings" | "files" | "updates" | "members" | "links" | "settings";
export const PROJECT_TABS: ProjectTab[] = ["sessions", "recordings", "files", "updates", "members", "links", "settings"];

export type Route =
  /** `#/` (aliases `#/vandaag`, `#/voor-jou`): Voor jou. */
  | { name: "home" }
  /** `#/taken` */
  | { name: "tasks" }
  /** `#/gesprekken`: recorded meetings. */
  | { name: "recordings" }
  /** `#/gesprekken/:id` */
  | { name: "recording"; recordingId: string }
  /** `#/sessies`: the full session history across projects. */
  | { name: "sessions" }
  /** `#/nieuw` or `#/nieuw/:projectId`: start a new session, optionally in a given project. */
  | { name: "new-session"; projectId: string | null }
  | { name: "projects" }
  | { name: "onboarding" }
  /** `#/p/:id` (tab Sessies) or `#/p/:id/c/:cid` (a session). */
  | { name: "project"; projectId: string; chatId: string | null }
  | { name: "project-recordings"; projectId: string }
  | { name: "project-files"; projectId: string }
  | { name: "project-updates"; projectId: string }
  /** `#/p/:id/routines[/:rid]`, shown inside the Updates tab. */
  | { name: "project-routines"; projectId: string; routineId: string | null }
  | { name: "project-members"; projectId: string }
  | { name: "project-links"; projectId: string }
  /** `#/p/:id/brein`: the Instellingen tab, group Brein. */
  | { name: "project-brain"; projectId: string }
  | {
      name: "project-settings";
      projectId: string;
      group?: SettingsGroup;
      /** An old section, kept so a link can still land on one row of the group; `files` and `brain` have their own routes. */
      section?: SettingsSection | null;
    }
  | { name: "routines"; routineId: string | null }
  | { name: "brain" }
  | { name: "settings"; group?: AppSettingsGroup | null }
  | { name: "not-found" };

/** A route that shows one chat session (the routes the top tab bar holds). */
export type SessionRoute = { name: "project"; projectId: string; chatId: string };

const enc = encodeURIComponent;

/** Which group an old settings section belongs to; `files` left settings for a tab, `brain` is the Brein group. */
export function settingsGroupOf(section: SettingsSection | null | undefined): SettingsGroup {
  switch (section) {
    case "instructions":
    case "skills":
    case "commands":
      return "agent";
    case "key":
    case "connections":
    case "permissions":
      return "toegang";
    case "brain":
      return "brein";
    case "activity":
      return "technisch";
    default:
      return "project";
  }
}

export function href(route: Route): string {
  switch (route.name) {
    case "home":
      return "#/";
    case "tasks":
      return "#/taken";
    case "recordings":
      return "#/gesprekken";
    case "recording":
      return `#/gesprekken/${enc(route.recordingId)}`;
    case "sessions":
      return "#/sessies";
    case "new-session":
      return route.projectId ? `#/nieuw/${enc(route.projectId)}` : "#/nieuw";
    case "projects":
      return "#/projecten";
    case "onboarding":
      return "#/welkom";
    case "project":
      return route.chatId ? `#/p/${enc(route.projectId)}/c/${enc(route.chatId)}` : `#/p/${enc(route.projectId)}`;
    case "project-recordings":
      return `#/p/${enc(route.projectId)}/gesprekken`;
    case "project-files":
      return `#/p/${enc(route.projectId)}/bestanden`;
    case "project-updates":
      return `#/p/${enc(route.projectId)}/updates`;
    case "project-routines":
      return route.routineId ? `#/p/${enc(route.projectId)}/routines/${enc(route.routineId)}` : `#/p/${enc(route.projectId)}/routines`;
    case "project-members":
      return `#/p/${enc(route.projectId)}/leden`;
    case "project-links":
      return `#/p/${enc(route.projectId)}/links`;
    case "project-brain":
      return `#/p/${enc(route.projectId)}/brein`;
    case "project-settings": {
      if (route.section === "files") return href({ name: "project-files", projectId: route.projectId });
      if (route.section === "brain") return href({ name: "project-brain", projectId: route.projectId });
      const group = route.group ?? settingsGroupOf(route.section);
      return group === "project" ? `#/p/${enc(route.projectId)}/instellingen` : `#/p/${enc(route.projectId)}/instellingen/${group}`;
    }
    case "routines":
      return route.routineId ? `#/routines/${enc(route.routineId)}` : "#/routines";
    case "brain":
      return "#/brein";
    case "settings":
      return route.group ? `#/instellingen/${route.group}` : "#/instellingen";
    case "not-found":
      return "#/niet-gevonden";
  }
}

function isSection(value: string | undefined): value is SettingsSection {
  return SETTINGS_SECTIONS.some((section) => section === value);
}

function isGroup(value: string | undefined): value is SettingsGroup {
  return SETTINGS_GROUPS.some((group) => group === value);
}

function isAppGroup(value: string | undefined): value is AppSettingsGroup {
  return APP_SETTINGS_GROUPS.some((group) => group === value);
}

function parseProject(projectId: string, third: string | undefined, fourth: string | undefined): Route {
  switch (third) {
    case undefined:
      return { name: "project", projectId, chatId: null };
    case "c":
      return fourth ? { name: "project", projectId, chatId: fourth } : { name: "not-found" };
    case "gesprekken":
      return { name: "project-recordings", projectId };
    case "bestanden":
      return { name: "project-files", projectId };
    case "updates":
      return { name: "project-updates", projectId };
    case "routines":
      return { name: "project-routines", projectId, routineId: fourth ?? null };
    case "leden":
      return { name: "project-members", projectId };
    case "links":
      return { name: "project-links", projectId };
    case "brein":
      return { name: "project-brain", projectId };
    case "instellingen":
      if (isGroup(fourth)) return { name: "project-settings", projectId, group: fourth, section: null };
      // Old section hashes stay as aliases (decision S1).
      if (fourth === "files") return { name: "project-files", projectId };
      if (fourth === "brain") return { name: "project-brain", projectId };
      if (isSection(fourth)) return { name: "project-settings", projectId, group: settingsGroupOf(fourth), section: fourth };
      return { name: "project-settings", projectId, group: "project", section: null };
    default:
      return { name: "not-found" };
  }
}

export function parse(hash: string): Route {
  const path = hash.replace(/^#/, "").split("?")[0] ?? "";
  const parts = path.split("/").filter(Boolean).map((part) => {
    try {
      return decodeURIComponent(part);
    } catch {
      return part;
    }
  });
  const [first, second, third, fourth] = parts;
  if (first === undefined || first === "vandaag" || first === "voor-jou") return { name: "home" };
  if (first === "taken") return { name: "tasks" };
  if (first === "gesprekken") return second ? { name: "recording", recordingId: second } : { name: "recordings" };
  if (first === "sessies") return { name: "sessions" };
  if (first === "nieuw") return { name: "new-session", projectId: second ?? null };
  if (first === "projecten") return { name: "projects" };
  if (first === "welkom") return { name: "onboarding" };
  if (first === "routines") return { name: "routines", routineId: second ?? null };
  if (first === "brein") return { name: "brain" };
  if (first === "instellingen") return { name: "settings", group: isAppGroup(second) ? second : null };
  if (first === "p" && second) return parseProject(second, third, fourth);
  return { name: "not-found" };
}

/** The project a route is about; for `#/nieuw/:projectId` the project the new session starts in. */
export function routeProjectId(route: Route): string | null {
  return "projectId" in route ? route.projectId : null;
}

/** The project tab a route shows, or null when the route is not a project page. */
export function routeTab(route: Route): ProjectTab | null {
  switch (route.name) {
    case "project":
      return "sessions";
    case "project-recordings":
      return "recordings";
    case "project-files":
      return "files";
    case "project-updates":
    case "project-routines":
      return "updates";
    case "project-members":
      return "members";
    case "project-links":
      return "links";
    case "project-brain":
    case "project-settings":
      return "settings";
    default:
      return null;
  }
}

/** Whether the route shows one session (`#/p/:id/c/:cid`). */
export function isSessionRoute(route: Route): route is SessionRoute {
  return route.name === "project" && route.chatId !== null;
}

/** The route of a project tab's own page (the tab strip's hrefs). */
export function projectTabRoute(projectId: string, tab: ProjectTab): Route {
  switch (tab) {
    case "sessions":
      return { name: "project", projectId, chatId: null };
    case "recordings":
      return { name: "project-recordings", projectId };
    case "files":
      return { name: "project-files", projectId };
    case "updates":
      return { name: "project-updates", projectId };
    case "members":
      return { name: "project-members", projectId };
    case "links":
      return { name: "project-links", projectId };
    case "settings":
      return { name: "project-settings", projectId, group: "project", section: null };
  }
}

function subscribe(callback: () => void) {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
}

export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash, () => "");
  return parse(hash);
}

export function navigate(route: Route, options: { replace?: boolean } = {}) {
  const target = href(route);
  if (window.location.hash === target) return;
  if (options.replace) {
    const url = new URL(window.location.href);
    url.hash = target;
    window.history.replaceState(null, "", url);
    // The route stack swaps its current entry instead of adding one (see `record`).
    pendingReplace = true;
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    pendingReplace = false;
  } else {
    window.location.hash = target;
  }
}

// ---------------------------------------------------------------------------
// In-app route stack for ⌘[ / ⌘] (brief §4): Electron has no browser chrome.
// ---------------------------------------------------------------------------

const MAX_STACK = 100;
const stack: string[] = [];
let index = -1;
/** Set while `navigate(…, { replace: true })` dispatches its hashchange: the step replaces, it adds nothing. */
let pendingReplace = false;

function currentHash(): string {
  return window.location.hash || "#/";
}

/** Records a hash: a step back or forward moves the cursor, anything else starts a new branch. */
function record(hash: string) {
  if (pendingReplace && index >= 0) {
    // A replace swaps the current entry, as the browser does: the replaced page leaves back/forward.
    pendingReplace = false;
    stack[index] = hash;
    // Never two of the same page side by side (a replace onto the page next to it).
    if (stack[index + 1] === hash) stack.splice(index + 1, 1);
    if (stack[index - 1] === hash) {
      stack.splice(index, 1);
      index -= 1;
    }
    return;
  }
  if (stack[index] === hash) return;
  if (stack[index - 1] === hash) {
    index -= 1;
    return;
  }
  if (stack[index + 1] === hash) {
    index += 1;
    return;
  }
  stack.splice(index + 1);
  stack.push(hash);
  if (stack.length > MAX_STACK) stack.shift();
  index = stack.length - 1;
}

/** Starts following the hash; call once at startup. */
export function watchRouteHistory(): () => void {
  record(currentHash());
  const onChange = () => record(currentHash());
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

/** For tests: forget the stack so each case starts empty. */
export function resetRouteHistoryForTests(): void {
  stack.splice(0);
  index = -1;
  pendingReplace = false;
}

export function canGoBack(): boolean {
  return index > 0;
}

export function canGoForward(): boolean {
  return index < stack.length - 1;
}

export function goBack(): void {
  const target = stack[index - 1];
  if (target !== undefined) window.location.hash = target;
}

export function goForward(): void {
  const target = stack[index + 1];
  if (target !== undefined) window.location.hash = target;
}
