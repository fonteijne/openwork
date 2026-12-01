import { createContext, useContext, useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { copy } from "~/copy";
import { cn } from "~/lib/cn";

/**
 * A page rendered inside another page's header (a project tab) has no header of its own: its leading
 * control and actions go into the host's slots instead, so the screen keeps one title.
 */
export type TopBarHostSlots = { leading: HTMLElement | null; actions: HTMLElement | null };
export const TopBarHost = createContext<TopBarHostSlots | null>(null);

/** The window title follows the page ("Voor jou · BonzaiWork"), so a screen reader hears where it is. */
export function useDocumentTitle(title: string | null) {
  useEffect(() => {
    document.title = title ? `${title} · ${copy.appName}` : copy.appName;
  }, [title]);
}

/**
 * The page heading a route change moves focus to when nothing else holds it (the drawer's trigger
 * unmounted with the old page): `data-page-title`, focusable by script only (tabIndex -1).
 */
export const PAGE_TITLE = "[data-page-title]";
/** A heading is not a control: focus put there by script draws no ring (it only tells assistive tech where it is). */
export const PAGE_TITLE_FOCUS = "outline-none";

/**
 * The one page column of the app-level pages (Sessies, Nieuw gesprek, Projecten, Gesprekken,
 * Instellingen, the not-found page and the loading skeleton): centred, at most 64rem, so the big
 * titles start at the same place on every page. Put it on the element that wraps `PageHeader` and
 * the page body.
 */
export const PAGE_COLUMN = "mx-auto w-full max-w-5xl";

/**
 * The page title in the content card (UI v2 §2): 40px semibold, 32px on phones. This deliberately
 * exceeds DESIGN.md V1 (headings ≤ 20px): the product owner's sketches set the scale.
 */
export function PageTitle(props: { children: ReactNode; className?: string }) {
  useDocumentTitle(typeof props.children === "string" ? props.children : null);
  return (
    <h1 tabIndex={-1} data-page-title="" className={cn("min-w-0 truncate text-3xl font-semibold text-foreground sm:text-4xl", PAGE_TITLE_FOCUS, props.className)}>
      {props.children}
    </h1>
  );
}

/**
 * The header at the top of a page, inside the content card (spec §3): an optional eyebrow (a
 * breadcrumb in sentence case), the big title, at most two actions on the right, and below it
 * whatever belongs to the title (a subtitle, a filter row). No border, no drag region: the tab
 * bar is the window's title bar now.
 */
export function PageHeader(props: { title: ReactNode; eyebrow?: ReactNode; actions?: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <header className={cn("flex shrink-0 flex-col gap-3 px-4 pt-6 pb-4 sm:px-8 sm:pt-8 sm:pb-6", props.className)}>
      {props.eyebrow ? <div className="min-w-0 truncate text-sm font-semibold text-electric-11">{props.eyebrow}</div> : null}
      <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-3">
        <div className="min-w-0 flex-1">{typeof props.title === "string" ? <PageTitle>{props.title}</PageTitle> : props.title}</div>
        {props.actions ? <div className="flex shrink-0 items-center gap-2">{props.actions}</div> : null}
      </div>
      {props.children}
    </header>
  );
}

/**
 * The old per-page bar, kept so the pages that still render it (routines, the personal agent)
 * restyle with the new layout: a light header row in the card, the title at `text-4xl` from
 * `PageTitle`, the actions on the right. Those pages keep their body in a centred 48rem column
 * with 24px padding, so the header row sits in that same column and the title lines up with the
 * content below it. `leading` stays for pages that put a control before the title; `details` is
 * accepted and ignored (UI v2 has no Details column).
 */
export function TopBar(props: { children?: ReactNode; actions?: ReactNode; className?: string; leading?: ReactNode; details?: boolean }) {
  const host = useContext(TopBarHost);

  if (host) {
    return (
      <>
        {host.leading && props.leading ? createPortal(props.leading, host.leading) : null}
        {host.actions && props.actions ? createPortal(props.actions, host.actions) : null}
      </>
    );
  }

  return (
    <header className={cn("mx-auto flex w-full max-w-3xl shrink-0 flex-wrap items-center gap-x-3 gap-y-2 px-4 pt-6 pb-2 sm:px-6 sm:pt-8 sm:pb-3", props.className)}>
      {props.leading}
      <div className="flex min-w-0 flex-1 items-center gap-3">{props.children}</div>
      {props.actions ? <div className="flex shrink-0 items-center gap-1.5">{props.actions}</div> : null}
    </header>
  );
}

/**
 * Was the "Details" toggle (⌘\). UI v2 has no Details column: a session shows its sources and
 * document itself. Kept as an export that renders nothing, so older pages still compile.
 */
export function DetailsToggle() {
  return null;
}
