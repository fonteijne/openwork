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
 * The one page column of the app-level pages (Sessies, Nieuw gesprek, Projecten, Opnames,
 * Instellingen, the not-found page and the loading skeleton): centred, at most 64rem, so the big
 * titles start at the same place on every page. Put it on the element that wraps `PageHeader` and
 * the page body.
 */
export const PAGE_COLUMN = "mx-auto w-full max-w-5xl";

/** A crumb that leads back (the bar's "Projects", the kicker above a title): muted ink that turns full on hover. */
export const CRUMB_LINK = "rounded-[5px] font-medium text-ink-muted transition-colors duration-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** Where you are, in the page bar: the page it belongs to as the way back, then this one ("Projects / Offertes"). */
export function Crumbs(props: { back: { label: string; href: string }; current?: ReactNode }) {
  return (
    <ol className="flex min-w-0 items-center gap-[7px]">
      <li className="shrink-0">
        <a href={props.back.href} className={CRUMB_LINK}>
          {props.back.label}
        </a>
      </li>
      {props.current ? (
        <>
          <li aria-hidden="true" className="shrink-0 font-medium text-ink-muted">
            /
          </li>
          <li className="flex min-w-0" aria-current="page">
            {props.current}
          </li>
        </>
      ) : null}
    </ol>
  );
}

/**
 * The page title in the hero (the design system's page hero, prototype `.ds-hero h1`): 30px/38px at 500 with
 * tight tracking. It wraps, so a phone never cuts a sentence off; a place that needs one line passes `truncate`
 * (or a breakpoint variant of it) in `className`.
 */
export function PageTitle(props: { children: ReactNode; className?: string }) {
  useDocumentTitle(typeof props.children === "string" ? props.children : null);
  return (
    <h1 tabIndex={-1} data-page-title="" className={cn("min-w-0 text-[30px] leading-[38px] font-medium tracking-[-0.02em] break-words text-balance text-ink", PAGE_TITLE_FOCUS, props.className)}>
      {props.children}
    </h1>
  );
}

/**
 * The top of an app page (the design system's page, prototype `.ds-header` and `.ds-hero`): a 52px bar across the
 * whole workspace, sticky at the top, with where you are on the left and the page's actions on the right; under it
 * the hero: an optional kicker, the title, and whatever belongs to the title (a subtitle, a filter row). The bar
 * spans the workspace from inside the page column through container units, so the page's `main` scrolls with
 * `overflow-x-hidden`.
 */
export function PageHeader(props: { title: ReactNode; eyebrow?: ReactNode; crumbs?: ReactNode; actions?: ReactNode; children?: ReactNode; className?: string }) {
  const crumbs = props.crumbs ?? (typeof props.title === "string" ? props.title : null);
  return (
    <>
      <div
        className="sticky top-0 z-20 ms-[calc(50%-50cqw)] flex h-[var(--bw-header-height)] w-[100cqw] shrink-0 items-center gap-4 border-b border-hairline bg-header px-6 backdrop-blur-[10px] @max-[520px]/wsmain:ps-4 @max-[520px]/wsmain:pe-3"
        data-testid="page-bar"
      >
        <nav aria-label={copy.ui2.session.breadcrumb} className="min-w-0 flex-1 truncate text-[13px] font-semibold text-ink">
          {crumbs}
        </nav>
        {props.actions ? <div className="flex shrink-0 items-center gap-2">{props.actions}</div> : null}
      </div>
      <header className={cn("flex shrink-0 flex-col gap-2.5 px-4 pt-7 pb-5 sm:px-8 sm:pt-8 sm:pb-6", props.className)}>
        {props.eyebrow ? <div className="min-w-0 truncate text-[11px] font-bold tracking-[0.04em] text-ink-kicker uppercase">{props.eyebrow}</div> : null}
        <div className="min-w-0">{typeof props.title === "string" ? <PageTitle>{props.title}</PageTitle> : props.title}</div>
        {props.children}
      </header>
    </>
  );
}

/**
 * The old per-page bar, kept so the pages that still render it (routines, the personal agent)
 * restyle with the new layout: a light header row in the card, the title at `text-4xl` from
 * `PageTitle`, the actions on the right. Those pages keep their body in a centred 48rem column
 * with 24px padding, so the header row sits in that same column and the title lines up with the
 * content below it. `leading` stays for pages that put a control before the title.
 */
export function TopBar(props: { children?: ReactNode; actions?: ReactNode; className?: string; leading?: ReactNode }) {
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
