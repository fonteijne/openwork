import { BackendError, type ProjectLink } from "./types";

/**
 * Project links, shared by both backends and the "Link toevoegen" dialog: only http(s) pages,
 * so a link can never run something on the person's computer when it opens.
 */

/** The link as it is stored (`https://` added when the person left it out), or null when it is no web page. */
export function normalizeLinkUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || /\s/.test(trimmed)) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (!url.hostname.includes(".") && url.hostname !== "localhost") return null;
  return url.href;
}

/** The host a row shows under the title ("example.com"). */
export function linkHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** A new link from the dialog's input; throws the Dutch sentence the dialog shows. */
export function createLink(input: { title: string; url: string }, id: string, now: number): ProjectLink {
  const url = normalizeLinkUrl(input.url);
  if (!url) throw new BackendError("invalid_url", "Dit is geen geldige link. Gebruik een webadres dat begint met https://.", 400);
  const title = input.title.trim().replace(/\s+/g, " ") || linkHost(url);
  return { id, title, url, addedAt: now };
}

/** Newest first; equal times keep their order. */
export function sortLinks(links: readonly ProjectLink[]): ProjectLink[] {
  return [...links].sort((a, b) => b.addedAt - a.addedAt);
}

/** Distinct, trimmed, sorted the Dutch way; empty values dropped. */
export function distinctClients(values: Iterable<string | null | undefined>): string[] {
  const seen = new Map<string, string>();
  for (const value of values) {
    const client = value?.trim().replace(/\s+/g, " ");
    if (client && !seen.has(client.toLocaleLowerCase("nl"))) seen.set(client.toLocaleLowerCase("nl"), client);
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b, "nl", { sensitivity: "base" }));
}

/** A client as stored: trimmed, single spaces, null when empty. */
export function normalizeClient(value: string | null | undefined): string | null {
  const client = value?.trim().replace(/\s+/g, " ");
  return client ? client : null;
}
