/**
 * A web address the person's browser can open: http(s) only, so no app scheme that needs a desktop
 * app. Pure, so the UI uses the same check on cards that were stored before the server checked them.
 */
export function openableLink(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}
