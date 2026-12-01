import { useEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";

import { copy } from "~/copy";
import { cn } from "~/lib/cn";
import { whenIdle } from "~/lib/idle";
import { lazyModule, useModule } from "~/lib/lazy-module";
import { useOpenedOnce } from "~/lib/use-opened-once";

import { Button } from "./button";

/**
 * Base UI's dialogs, off the first load. Fetched in idle time so the first
 * open is instant, and on that open at the latest.
 */
const dialogs = lazyModule(() => import("@base-ui/react/dialog").then((module) => module.Dialog));
const alerts = lazyModule(() => import("@base-ui/react/alert-dialog").then((module) => module.AlertDialog));
if (typeof window !== "undefined") {
  whenIdle(() => void dialogs.load());
  whenIdle(() => void alerts.load());
}

/**
 * Every modal dims what is behind it, also when it opens from another dialog, the agenda panel or a
 * sheet: Base UI skips the backdrop of a nested dialog unless `forceRender` is set.
 */
const BACKDROP =
  "fixed inset-0 z-50 bg-backdrop transition-opacity duration-150 data-[starting-style]:opacity-0 data-[ending-style]:opacity-0 data-[ending-style]:duration-100";

/**
 * Centered on desktop, a bottom sheet on phones. Focus is trapped, esc and an
 * outside press close it, focus returns to the trigger (Base UI).
 *
 * `variant="hero"` (UI v2, new project): 32px radius, 40px padding, an optional electric `eyebrow`
 * (a breadcrumb in sentence case, never all caps: C7), a 40px title, an optional `description`, an
 * outlined round close button and a borderless, right-aligned footer. `description` also works on
 * the default variant (one muted line under the title).
 */
export function Dialog(props: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  /** `xl` is the wide hero (new project, sketch 05: about 860px). */
  size?: "md" | "lg" | "xl";
  initialFocus?: React.RefObject<HTMLElement | null>;
  variant?: "default" | "hero";
  /** Hero only: the breadcrumb above the title ("Projecten / Nieuw"). */
  eyebrow?: ReactNode;
  description?: ReactNode;
}) {
  // Lists render a dialog per row; none of them costs anything until opened.
  const DialogPrimitive = useModule(dialogs, useOpenedOnce(props.open));
  if (!DialogPrimitive) return null;
  const hero = props.variant === "hero";
  return (
    <DialogPrimitive.Root open={props.open} onOpenChange={(open) => props.onOpenChange(open)}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop forceRender className={BACKDROP} />
        <DialogPrimitive.Popup
          initialFocus={props.initialFocus}
          className={cn(
            "fixed z-50 flex max-h-[min(92dvh,calc(100dvh-env(safe-area-inset-top)-16px))] flex-col overflow-hidden bg-popover text-popover-foreground shadow-shell outline-none transition-[opacity,transform] duration-180 ease-soft data-[ending-style]:duration-100",
            "inset-x-0 bottom-0 pb-[env(safe-area-inset-bottom)] data-[starting-style]:translate-y-6 data-[starting-style]:opacity-0 data-[ending-style]:translate-y-4 data-[ending-style]:opacity-0",
            "sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-[12vh] sm:max-h-[84dvh] sm:w-[calc(100%-2rem)] sm:-translate-x-1/2 sm:pb-0 sm:data-[starting-style]:translate-y-1 sm:data-[ending-style]:translate-y-0",
            // One radius token per class list: cn() keeps rounded-dialog next to rounded-window instead of replacing it.
            hero ? "rounded-t-dialog sm:top-[8vh] sm:rounded-dialog" : "rounded-t-window sm:rounded-window",
            hero
              ? props.size === "md"
                ? "sm:max-w-xl"
                : props.size === "xl"
                  ? "sm:max-w-[54rem]"
                  : "sm:max-w-2xl"
              : props.size === "lg" || props.size === "xl"
                ? "sm:max-w-2xl"
                : "sm:max-w-md",
          )}
        >
          {hero ? (
            <div className="relative shrink-0 px-6 pt-6 pe-20 pb-6 sm:px-10 sm:pt-10 sm:pe-24">
              {props.eyebrow ? <p className="mb-3 text-sm font-semibold text-electric-11 sm:mb-4">{props.eyebrow}</p> : null}
              <DialogPrimitive.Title className="text-3xl font-semibold text-foreground sm:text-4xl">{props.title}</DialogPrimitive.Title>
              {props.description ? <DialogPrimitive.Description className="mt-3 text-lg text-muted-foreground sm:mt-5">{props.description}</DialogPrimitive.Description> : null}
              <DialogPrimitive.Close
                render={<Button variant="secondary" size="icon-xl" aria-label={copy.common.close} className="absolute end-4 top-4 sm:end-6 sm:top-6" />}
              >
                <X />
              </DialogPrimitive.Close>
            </div>
          ) : (
            <div className="flex shrink-0 items-start justify-between gap-3 px-5 pt-4 pb-2">
              <div className="min-w-0 pt-1">
                <DialogPrimitive.Title className="text-base font-semibold text-foreground">{props.title}</DialogPrimitive.Title>
                {props.description ? <DialogPrimitive.Description className="mt-1 text-sm text-muted-foreground">{props.description}</DialogPrimitive.Description> : null}
              </div>
              <DialogPrimitive.Close render={<Button variant="quiet" size="icon-sm" aria-label={copy.common.close} />}>
                <X />
              </DialogPrimitive.Close>
            </div>
          )}
          <DialogBody hero={hero} footer={props.footer}>
            {props.children}
          </DialogBody>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/** True while `element` has more content below what it shows; follows scrolling and size changes. */
function useMoreBelow(element: HTMLElement | null): boolean {
  const [moreBelow, setMoreBelow] = useState(false);
  useEffect(() => {
    if (!element) return;
    const measure = () => setMoreBelow(element.scrollHeight - element.scrollTop - element.clientHeight > 1);
    measure();
    element.addEventListener("scroll", measure, { passive: true });
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    // The content grows without the scroller resizing (a disclosure opening, an error line).
    for (const child of element.children) observer.observe(child);
    return () => {
      element.removeEventListener("scroll", measure);
      observer.disconnect();
    };
  }, [element]);
  return moreBelow;
}

/**
 * The scrolling body and the footer. The hero footer has no border, so while the body hides more
 * below (a short window, "Meer opties" under the fold) it shows a hairline and the body fades out
 * at its bottom edge: the cue that there is more to scroll to.
 */
function DialogBody(props: { hero: boolean; footer?: ReactNode; children: ReactNode }) {
  const [body, setBody] = useState<HTMLDivElement | null>(null);
  const moreBelow = useMoreBelow(props.hero ? body : null);
  return (
    <>
      <div
        ref={setBody}
        className={cn(
          "min-h-0 flex-1 overflow-y-auto",
          // Hero: the 24/32px gap above the buttons is split with the footer, so its hairline sits mid-gap.
          props.hero ? "px-6 pb-2 sm:px-10" : "px-5 pt-1 pb-5",
          moreBelow && "[mask-image:linear-gradient(to_bottom,black_calc(100%_-_3rem),transparent)]",
        )}
        data-more-below={moreBelow || undefined}
      >
        {props.children}
      </div>
      {props.footer ? (
        <div
          className={cn(
            "flex shrink-0 flex-col-reverse gap-2 sm:flex-row sm:justify-end",
            props.hero ? "border-t px-6 pt-4 pb-6 sm:gap-3 sm:px-10 sm:pt-6 sm:pb-10" : "border-t border-border px-5 py-3",
            props.hero && (moreBelow ? "border-border" : "border-transparent"),
          )}
        >
          {props.footer}
        </div>
      ) : null}
    </>
  );
}

/** Confirmation for destructive or external actions only (DESIGN.md P8, P9). */
export function ConfirmDialog(props: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  body: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  busy?: boolean;
  tone?: "danger" | "primary";
}) {
  const AlertPrimitive = useModule(alerts, useOpenedOnce(props.open));
  if (!AlertPrimitive) return null;
  return (
    <AlertPrimitive.Root open={props.open} onOpenChange={(open) => props.onOpenChange(open)}>
      <AlertPrimitive.Portal>
        <AlertPrimitive.Backdrop forceRender className={BACKDROP} />
        <AlertPrimitive.Popup className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-window bg-popover p-5 text-popover-foreground shadow-shell outline-none transition-[opacity,transform] duration-150 data-[starting-style]:scale-[0.98] data-[starting-style]:opacity-0 data-[ending-style]:opacity-0 data-[ending-style]:duration-100">
          <AlertPrimitive.Title className="text-base font-semibold">{props.title}</AlertPrimitive.Title>
          <AlertPrimitive.Description className="mt-2 text-sm text-muted-foreground">{props.body}</AlertPrimitive.Description>
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <AlertPrimitive.Close render={<Button variant="secondary" />}>{copy.common.cancel}</AlertPrimitive.Close>
            <Button variant={props.tone === "primary" ? "primary" : "danger"} onClick={props.onConfirm} disabled={props.busy}>
              {props.confirmLabel}
            </Button>
          </div>
        </AlertPrimitive.Popup>
      </AlertPrimitive.Portal>
    </AlertPrimitive.Root>
  );
}

/** A panel that slides in from an edge: navigation on phones, the sidecar on small screens. */
export function Sheet(props: { open: boolean; onOpenChange: (open: boolean) => void; side: "left" | "right"; label: string; children: ReactNode; className?: string }) {
  const DialogPrimitive = useModule(dialogs, useOpenedOnce(props.open));
  if (!DialogPrimitive) return null;
  return (
    <DialogPrimitive.Root open={props.open} onOpenChange={(open) => props.onOpenChange(open)}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop forceRender className={BACKDROP} />
        <DialogPrimitive.Popup
          aria-label={props.label}
          className={cn(
            "fixed inset-y-0 z-50 flex w-[min(88vw,340px)] flex-col bg-background shadow-shell outline-none transition-transform duration-200 ease-soft data-[ending-style]:duration-150",
            props.side === "left"
              ? "left-0 pl-[env(safe-area-inset-left)] data-[starting-style]:-translate-x-full data-[ending-style]:-translate-x-full"
              : "right-0 pr-[env(safe-area-inset-right)] data-[starting-style]:translate-x-full data-[ending-style]:translate-x-full",
            props.className,
          )}
        >
          {props.children}
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/**
 * A non-modal panel on the right (agenda plan §7.2): no backdrop, no focus trap, no scroll lock, so the
 * page stays usable and the composer stays typable. Opening moves focus into the panel; Esc inside it
 * closes it and focus returns where it was (Base UI). A press elsewhere, focus moving out, or Esc
 * pressed elsewhere (the composer, a permission card) leave it open and reach the page as usual.
 */
export function Panel(props: { open: boolean; onOpenChange: (open: boolean) => void; label: string; children: ReactNode; className?: string; initialFocus?: React.RefObject<HTMLElement | null> }) {
  const DialogPrimitive = useModule(dialogs, useOpenedOnce(props.open));
  const popup = useRef<HTMLDivElement>(null);
  if (!DialogPrimitive) return null;
  return (
    <DialogPrimitive.Root
      open={props.open}
      modal={false}
      disablePointerDismissal
      onOpenChange={(open, details) => {
        if (!open && details.reason === "escape-key") {
          const target = details.event.target;
          if (!(target instanceof Node) || !popup.current?.contains(target)) {
            details.allowPropagation();
            details.cancel();
            return;
          }
        }
        props.onOpenChange(open);
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Popup
          ref={popup}
          aria-label={props.label}
          // Non-modal: the window's chords (⌘\, ⌘K) keep working from inside (`inOverlay`, S6).
          data-nonmodal=""
          initialFocus={props.initialFocus}
          onKeyDown={(event) => {
            // Window shortcuts of the page (Enter approves a permission card) are not for the panel.
            if (event.key === "Enter") event.stopPropagation();
          }}
          className={cn(
            "fixed inset-y-2 right-2 z-40 flex w-[min(calc(100vw-1rem),360px)] flex-col overflow-hidden rounded-window bg-popover text-popover-foreground shadow-shell outline-none transition-[opacity,transform] duration-180 ease-soft data-[ending-style]:duration-120",
            "data-[starting-style]:translate-x-3 data-[starting-style]:opacity-0 data-[ending-style]:translate-x-2 data-[ending-style]:opacity-0",
            props.className,
          )}
        >
          {props.children}
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
