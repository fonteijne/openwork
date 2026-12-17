/**
 * Bringing something into view by script, without moving the app around it. `scrollIntoView` scrolls
 * every ancestor, `overflow: hidden` ones included: in a low window it pushed the breadcrumb, the tabs
 * and the dock out of view for good. Only the scroll area marked with `SCROLLER` moves.
 */

/** The attribute that marks a page's own scroll area (the chat's). */
export const SCROLLER = "data-scroller";

/** The marked scroll area `element` stands in, or null outside one. */
export const scrollerOf = (element: Element): HTMLElement | null => element.closest<HTMLElement>(`[${SCROLLER}]`);

/** Puts the top of `target` `offset` px below the top of `scroller`, by setting that scroller's `scrollTop` only. */
export function scrollToTop(scroller: HTMLElement, target: Element, offset = 0): void {
  scroller.scrollTop = Math.max(0, target.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - offset);
}

/** Whether any part of `target` is within the visible part of `scroller`. */
export function inView(scroller: HTMLElement, target: Element): boolean {
  const area = scroller.getBoundingClientRect();
  const box = target.getBoundingClientRect();
  return box.bottom > area.top && box.top < area.bottom;
}
