import { useSyncExternalStore } from "react";

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (callback) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", callback);
      return () => media.removeEventListener("change", callback);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** ≥640px (Tailwind `sm`): room for secondary columns in lists. */
export const SMALL_UP = "(min-width: 640px)";
/** ≥1280px: room for the sidecar next to the chat. */
export const WIDE = "(min-width: 1280px)";
/** ≥920px: the sidebar is a column; below it hides and the window bar's menu button opens it (design system Shell). */
export const DESKTOP = "(min-width: 920px)";

/**
 * The behavior for a script scroll: an explicit "smooth" overrides the CSS reduced-motion rule,
 * so ask first (DESIGN.md V6).
 */
export function scrollBehavior(): ScrollBehavior {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}
