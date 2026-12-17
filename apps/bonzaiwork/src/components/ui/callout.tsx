import { forwardRef, useId, type HTMLAttributes, type ReactNode } from "react";

import { ownCardFocus } from "~/lib/card-keys";
import { cn } from "~/lib/cn";

import { Chip } from "./chip";

export type CalloutProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  /** Leading 16px lucide icon; the slot tints with the tone. A question with a `kicker` has none (ClarifyCard). */
  icon?: ReactNode;
  /** A question's blue kicker above it, the topic in a few words (design-system/components/ClarifyCard). */
  kicker?: ReactNode;
  /** A status tag at the end of the title row ("Waiting for you"). */
  badge?: ReactNode;
  /** The one bold sentence: what will happen, to what (P9). */
  title: ReactNode;
  /** A command or file name, verbatim in mono ("rm -rf dist", "prijslijst-2027.md"). */
  chip?: ReactNode;
  /** One state line naming action · data · risk ("Schrijft prijslijst-2027.md · terug te draaien"). */
  state?: ReactNode;
  /** Buttons with their Kbd chords; the first is the primary. */
  actions?: ReactNode;
  /** A real link at the end of the actions row ("Chat openen"). */
  link?: ReactNode;
  /** A decision is open: the card is the focal element (T4). */
  decision?: boolean;
  /**
   * Which decision: `approval` is the design system's ApprovalCard (warm fill, amber outline and title), `question`
   * its ClarifyCard and every other decision (a white card, the icon in blue). Default `question`; only a permission
   * request is an `approval`.
   */
  kind?: "approval" | "question";
  /** `failure` draws a red hairline (C5: red is for failures only); `neutral` the plain card ring. */
  tone?: "neutral" | "failure";
  /** Kept for callers; every inline card has the 14px card corner now. */
  radius?: "window" | "shell";
  /** The kind of card for assistive tech ("De agent vraagt toestemming"); read before the title. */
  label: string;
  /** The card's own chords for assistive tech (`aria-keyshortcuts`), e.g. "Enter Escape". */
  keyShortcuts?: string;
  /**
   * Extra content under the state line (RadioCards, a text field). When the card is capped in
   * height (`min-h-0` in a bounded flex column, like the chat dock), only this part scrolls: the
   * sentence, the state line and the actions stay in view (T4).
   */
  children?: ReactNode;
  /**
   * The card stands in the page (the chat's own scroll), not in a capped dock: the extra content
   * grows with the page and never gets a scrollbar of its own (S4).
   */
  inPage?: boolean;
  testId?: string;
};

/** The status tag of a card (the design system's 6px tag in amber): "Waiting for you". */
function Badge(props: { children: ReactNode }) {
  return <span className="inline-flex shrink-0 items-center rounded-tag bg-waiting-soft px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap text-waiting-ink">{props.children}</span>;
}

/**
 * The one card shell for permission, question, brain, proposal and routine-attention objects
 * (brief §12; DESIGN.md T4, P9, S1): icon, bold sentence, optional mono chip, one state line,
 * an actions row with chords, an optional link. Only an open decision gets the amber ring; a
 * failure a red hairline; everything else the plain card ring. Key chords belong to the card
 * element: pass `tabIndex` and `onKeyDown` and they apply here, never on `window` (brief §4).
 */
export const Callout = forwardRef<HTMLDivElement, CalloutProps>(function Callout(
  { icon, kicker, badge, title, chip, state, actions, link, decision, kind = "question", tone = "neutral", radius = "window", label, keyShortcuts, children, inPage, testId, className, onPointerDown, ...rest },
  ref,
) {
  const id = useId();
  // A focused card announces kind + what will happen, then the state line (action · data · risk,
  // P9), as a group, not a landmark: five cards are not five regions.
  const sameAsTitle = typeof title === "string" && title === label;
  const approval = Boolean(decision) && kind === "approval";
  // An open question is set as the design system's ClarifyCard question: 15px 600, a step up from a card title.
  const question = Boolean(decision) && kind === "question" && kicker !== undefined;
  return (
    <div
      ref={ref}
      role="group"
      aria-labelledby={sameAsTitle ? `${id}-title` : `${id}-kind ${id}-title`}
      aria-describedby={state ? `${id}-state` : undefined}
      aria-keyshortcuts={keyShortcuts}
      onPointerDown={(event) => {
        ownCardFocus(event);
        onPointerDown?.(event);
      }}
      data-testid={testId}
      data-decision={decision ? "" : undefined}
      data-tone={tone}
      className={cn(
        // Inline cards are flat (design system): a hairline outline, 14px corners, no shadow. `outline-none` also sets
        // `--tw-outline-style: none`, so the focus ring names its style again (never a missing ring).
        "bw-enter flex flex-col rounded-card border p-4 text-ink outline-none focus-visible:outline-solid focus-visible:outline-[1.5px] focus-visible:outline-offset-0 focus-visible:outline-accent focus-visible:shadow-focus",
        approval ? "border-approval-line bg-approval" : tone === "failure" ? "border-danger-line bg-error-bg" : "border-line bg-canvas",
        className,
      )}
      {...rest}
    >
      {sameAsTitle ? null : (
        <span id={`${id}-kind`} className="sr-only">
          {label}
        </span>
      )}
      <div className="flex min-h-0 gap-2.5">
        {icon ? (
          <span
            aria-hidden="true"
            className={cn(
              "mt-px flex self-start size-[18px] shrink-0 items-center justify-center [&_svg]:size-[15px] [&_svg]:stroke-[1.9]",
              tone === "failure" ? "text-danger" : approval ? "text-waiting-ink" : decision ? "text-accent" : "text-ink-muted",
            )}
          >
            {icon}
          </span>
        ) : null}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          {kicker !== undefined ? (
            <div className="mb-1.5 flex shrink-0 items-center gap-2.5">
              <span className="min-w-0 flex-1 truncate text-[11px] font-semibold tracking-[0.03em] text-accent uppercase">{kicker}</span>
              {badge ? <Badge>{badge}</Badge> : null}
            </div>
          ) : null}
          <div className="flex shrink-0 items-start gap-2.5">
            <p id={`${id}-title`} className={cn("min-w-0 flex-1", question ? "text-[15px] leading-[1.45] font-semibold" : "text-card-title", approval ? "text-waiting-ink" : "text-ink")}>
              {title}
              {chip ? (
                <>
                  {" "}
                  <Chip mono className="align-[-2px]">
                    {chip}
                  </Chip>
                </>
              ) : null}
            </p>
            {badge && kicker === undefined ? <Badge>{badge}</Badge> : null}
          </div>
          {state ? (
            <p id={`${id}-state`} className="mt-1 shrink-0 text-[13px] leading-snug text-ink-body">
              {state}
            </p>
          ) : null}
          {/* -m-1 p-1 keeps the focus rings of the fields inside visible once the body scrolls (V7); the fade says more is hidden. */}
          {children ? <div className={cn("-mx-1 mt-2 -mb-1 min-h-0 p-1", !inPage && "overflow-y-auto overscroll-contain bw-scroll-fade")}>{children}</div> : null}
          {actions || link ? (
            <div className="mt-3.5 flex shrink-0 flex-wrap items-center gap-2">
              {actions}
              {link ? <span className="ms-auto text-label text-accent [&_a]:underline-offset-2 [&_a:hover]:underline">{link}</span> : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
});
