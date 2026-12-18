import { copy } from "~/copy";

import { createLink, distinctClients, sortLinks } from "../links";
import { BackendError, type Backend } from "../types";

import type { MetaStore } from "./meta";

/**
 * The v2 extras against the local OpenWork server. Links and the client live in ProjectMeta
 * (server or device, like pins). The server has no recordings, members or sharing yet: those
 * answer honestly empty or "unsupported", never pretend (docs/bonzaiwork/ontbrekende-server-routes.md).
 */

export function createLiveExtras(meta: MetaStore, newId: () => string = randomId, now: () => number = Date.now): Pick<Backend, "recordings" | "members" | "links" | "clients"> {
  // Meetings are off in this version: the meetings' own sentence, which says whom to ask (not the general one).
  const unsupported = () => new BackendError("unsupported", copy.ui2.global.recordings.locked, 501);
  return {
    recordings: {
      list: async () => [],
      get: async () => {
        throw unsupported();
      },
      setReviewed: async () => {
        throw unsupported();
      },
      assign: async () => {
        throw unsupported();
      },
    },

    // No team on the server: the UI shows the person alone ("Alleen jij").
    members: { list: async () => [] },

    links: {
      async list(projectId) {
        return sortLinks((await meta.get(projectId)).links);
      },
      async add(projectId, input) {
        const link = createLink(input, newId(), now());
        const current = await meta.get(projectId);
        await meta.patch(projectId, { links: [link, ...current.links.filter((entry) => entry.id !== link.id)] });
        return link;
      },
      async remove(projectId, linkId) {
        const current = await meta.get(projectId);
        if (!current.links.some((entry) => entry.id === linkId)) return;
        await meta.patch(projectId, { links: current.links.filter((entry) => entry.id !== linkId) });
      },
    },

    clients: {
      async list() {
        return distinctClients([...(await meta.all()).values()].map((entry) => entry.client));
      },
    },
  };
}

function randomId(): string {
  const random = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10);
  return `l-${Date.now().toString(36)}-${random}`;
}
