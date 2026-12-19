import { normalizeClient, normalizeLinkUrl } from "../links";
import { PROJECT_COLORS, PROJECT_ICONS, type ProjectColor, type ProjectIcon, type ProjectLink } from "../types";
import { readLocalJson, writeLocalJson } from "~/lib/storage";

import { enc, request, type Connection } from "./http";
import { field, items, list, num, rec, str, strings } from "./read";

/**
 * ProjectMeta from frontend-contract §7.1: what a workspace lacks to be a
 * project (description, color, pins, archive, chat notes). Stored by the
 * server once `/bonzaiwork/projects` exists, until then on this device, so the
 * screens work today and move to the server without changing.
 */
export type ProjectMeta = {
  description: string | null;
  color: ProjectColor | null;
  icon: ProjectIcon | null;
  pinned: boolean;
  archivedAt: number | null;
  pinnedChatIds: string[];
  archivedChatIds: string[];
  chatNotes: Record<string, string>;
  /** The client ("Klant"), free text. */
  client: string | null;
  /** Project links, newest first as stored; only http(s) survive the reader. */
  links: ProjectLink[];
};

export const EMPTY_META: ProjectMeta = {
  description: null,
  color: null,
  icon: null,
  pinned: false,
  archivedAt: null,
  pinnedChatIds: [],
  archivedChatIds: [],
  chatNotes: {},
  client: null,
  links: [],
};

function isColor(value: unknown): value is ProjectColor {
  return PROJECT_COLORS.some((color) => color === value);
}

function isIcon(value: unknown): value is ProjectIcon {
  return PROJECT_ICONS.some((icon) => icon === value);
}

/** One stored link, or null when it is broken or no web page (a device store edited by hand, an older server). */
export function readLink(value: unknown): ProjectLink | null {
  const id = str(value, "id");
  const raw = str(value, "url");
  const url = raw === undefined ? null : normalizeLinkUrl(raw);
  if (!id || !url) return null;
  const title = str(value, "title")?.trim();
  return { id, title: title || url, url, addedAt: num(value, "addedAt") ?? 0 };
}

export function readMeta(value: unknown): ProjectMeta {
  const notes = rec(field(value, "chatNotes")) ?? {};
  const color = field(value, "color");
  const icon = field(value, "icon");
  return {
    description: str(value, "description") ?? null,
    color: isColor(color) ? color : null,
    icon: isIcon(icon) ? icon : null,
    pinned: field(value, "pinned") === true,
    archivedAt: num(value, "archivedAt") ?? null,
    pinnedChatIds: strings(field(value, "pinnedChatIds")),
    archivedChatIds: strings(field(value, "archivedChatIds")),
    chatNotes: Object.fromEntries(Object.entries(notes).filter((entry): entry is [string, string] => typeof entry[1] === "string")),
    client: normalizeClient(str(value, "client")),
    links: list(value, "links").flatMap((entry) => readLink(entry) ?? []),
  };
}

export interface MetaStore {
  readonly where: "server" | "device";
  all(): Promise<Map<string, ProjectMeta>>;
  get(projectId: string): Promise<ProjectMeta>;
  patch(projectId: string, patch: Partial<ProjectMeta>): Promise<ProjectMeta>;
  remove(projectId: string): Promise<void>;
}

const DEVICE_KEY = "bonzaiwork.meta.v1";

/**
 * Projects no longer narrow their key's models (decided 18 December 2026): the lists they kept are deleted, once,
 * the first time the store is read.
 */
function withoutModelLists(stored: Record<string, unknown>): Record<string, unknown> | null {
  if (!Object.values(stored).some((value) => field(value, "allowedModels") !== undefined)) return null;
  return Object.fromEntries(
    Object.entries(stored).map(([id, value]) => [id, Object.fromEntries(Object.entries(rec(value) ?? {}).filter(([name]) => name !== "allowedModels"))]),
  );
}

export function deviceMetaStore(scope: string): MetaStore {
  const key = `${DEVICE_KEY}.${scope}`;
  const load = (): Record<string, unknown> => {
    const stored = rec(readLocalJson(key)) ?? {};
    const cleaned = withoutModelLists(stored);
    if (!cleaned) return stored;
    writeLocalJson(key, cleaned);
    return cleaned;
  };
  return {
    where: "device",
    async all() {
      return new Map(Object.entries(load()).map(([id, value]) => [id, readMeta(value)]));
    },
    async get(projectId) {
      return readMeta(load()[projectId] ?? EMPTY_META);
    },
    async patch(projectId, patch) {
      const stored = load();
      const next = { ...readMeta(stored[projectId] ?? EMPTY_META), ...patch };
      writeLocalJson(key, { ...stored, [projectId]: next });
      return next;
    },
    async remove(projectId) {
      const { [projectId]: _removed, ...rest } = load();
      writeLocalJson(key, rest);
    },
  };
}

export function serverMetaStore(connection: Connection): MetaStore {
  return {
    where: "server",
    async all() {
      const payload = await request(connection, "/bonzaiwork/projects");
      const result = new Map<string, ProjectMeta>();
      for (const entry of items(payload).length ? items(payload) : list(payload, "projects")) {
        const id = str(entry, "workspaceId") ?? str(entry, "id");
        if (id) result.set(id, readMeta(rec(field(entry, "meta")) ?? entry));
      }
      return result;
    },
    async get(projectId) {
      const payload = await request(connection, `/bonzaiwork/projects/${enc(projectId)}`);
      return readMeta(rec(field(payload, "meta")) ?? payload);
    },
    async patch(projectId, patch) {
      const payload = await request(connection, `/bonzaiwork/projects/${enc(projectId)}`, { method: "PATCH", body: patch });
      return readMeta(rec(field(payload, "meta")) ?? payload);
    },
    async remove() {
      // The server drops metadata together with the workspace.
    },
  };
}
