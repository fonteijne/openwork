import { useEffect, useRef, type ReactNode } from "react";
import { Tabs as TabsPrimitive } from "@base-ui/react/tabs";

import { cn } from "~/lib/cn";

export type TabItem<V extends string> = {
  value: V;
  label: ReactNode;
  /** A trailing count ("Bestanden 12"); null or 0 renders nothing. */
  count?: number | null;
  icon?: ReactNode;
  disabled?: boolean;
  /** Tabs that are routes render as real anchors (typed routes stay anchors; brief §11). */
  href?: string;
};

/**
 * How the tabs look:
 * - `pill` (default): the active tab is a sand pill on the page, a page pill on sand (`surface`).
 * - `stone` (UI v2): the active tab is a stone pill ("Antwoord" | "Bronnen 2").
 * - `underline` (UI v2): text tabs on a hairline; the active one is electric with a 2px electric
 *   line on that hairline (project tabs "Sessies · Gesprekken · …").
 */
export type TabsVariant = "pill" | "stone" | "underline";

const TAB_BASE =
  "flex shrink-0 select-none items-center gap-1.5 whitespace-nowrap text-muted-foreground outline-none transition-colors duration-100 hover:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2 data-[disabled]:pointer-events-none data-[disabled]:opacity-45 [&_svg]:size-4 [&_svg]:shrink-0";

const TAB_VARIANT: Record<TabsVariant, string> = {
  pill: "h-8 rounded-full px-3 text-sm hover:bg-hover data-[active]:font-semibold data-[active]:text-foreground pointer-coarse:h-11",
  stone: "h-9 rounded-full px-4 text-base hover:bg-hover data-[active]:bg-stone-3 data-[active]:font-semibold data-[active]:text-foreground pointer-coarse:h-11",
  underline:
    "relative h-11 rounded-sm px-0 text-base after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-transparent data-[active]:font-semibold data-[active]:text-electric-11 data-[active]:after:bg-electric-11 pointer-coarse:h-12",
};

const LIST_VARIANT: Record<TabsVariant, string> = {
  pill: "-mx-1 gap-0.5 px-1 py-0.5",
  stone: "-mx-1 gap-1 px-1 py-0.5",
  // The hairline is an inset shadow on the list so the active line (inside the tab) can sit on it without overflowing the scroller.
  underline: "gap-6 shadow-[inset_0_-1px_0_var(--color-border)]",
};

/**
 * Tabs on Base UI (DESIGN.md P5): roving focus, ←/→, aria-selected and aria-controls come from
 * the primitive. The active tab is a pill like the sidebar's active pill: on the page a sand pill,
 * on a sand surface (`surface="sand"`) a page-colored pill with the card ring. The list scrolls
 * sideways on narrow screens and keeps the active tab in view, so the same component is the
 * phone's pill strip (brief §6).
 */
export function Tabs<V extends string>(props: {
  value: V;
  onValueChange: (value: V) => void;
  items: readonly TabItem<V>[];
  /** Names the tab list for assistive tech ("Projectonderdelen"). */
  label: string;
  /** Pill variant only: the surface the list sits on. */
  surface?: "page" | "sand";
  variant?: TabsVariant;
  /** Panels (`TabPanel`), or nothing when a router renders the content. */
  children?: ReactNode;
  className?: string;
  listClassName?: string;
}) {
  const list = useRef<HTMLDivElement>(null);
  const isItem = (value: unknown): value is V => props.items.some((item) => item.value === value);
  const linked = props.items.some((item) => item.href !== undefined);
  const variant = props.variant ?? "pill";

  useEffect(() => {
    // Phone pill strip: the active tab stays in view (brief §6). Only the list scrolls, sideways and
    // without animation: scrollIntoView would also scroll the page when the strip sits below the fold.
    const strip = list.current;
    const active = strip?.querySelector<HTMLElement>("[data-active]");
    if (!strip || !active) return;
    const box = active.getBoundingClientRect();
    const start = box.left - strip.getBoundingClientRect().left + strip.scrollLeft;
    const end = start + box.width;
    if (start < strip.scrollLeft) strip.scrollLeft = start;
    else if (end > strip.scrollLeft + strip.clientWidth) strip.scrollLeft = end - strip.clientWidth;
  }, [props.value]);

  return (
    <TabsPrimitive.Root
      value={props.value}
      onValueChange={(value) => {
        if (isItem(value)) props.onValueChange(value);
      }}
      className={cn("flex min-w-0 flex-col", props.className)}
    >
      <TabsPrimitive.List
        ref={list}
        aria-label={props.label}
        // Route tabs activate on press/enter, not on arrow focus: focusing must not navigate.
        activateOnFocus={!linked}
        className={cn("flex shrink-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden", LIST_VARIANT[variant], props.listClassName)}
      >
        {props.items.map((item) => (
          <TabsPrimitive.Tab
            key={item.value}
            value={item.value}
            disabled={item.disabled}
            nativeButton={item.href === undefined}
            render={item.href !== undefined ? <a href={item.href} /> : undefined}
            className={cn(
              TAB_BASE,
              TAB_VARIANT[variant],
              variant === "pill" && (props.surface === "sand" ? "data-[active]:bg-background data-[active]:shadow-card" : "data-[active]:bg-sand-3"),
            )}
          >
            {item.icon}
            <span className="truncate">{item.label}</span>
            {item.count ? <span className={cn("tabular-nums", variant === "pill" ? "text-subtle-foreground" : "text-current")}>{item.count}</span> : null}
          </TabsPrimitive.Tab>
        ))}
      </TabsPrimitive.List>
      {props.children}
    </TabsPrimitive.Root>
  );
}

/** The content of one tab; only the active panel renders (`keepMounted` keeps the others in the DOM). */
export function TabPanel<V extends string>(props: { value: V; children: ReactNode; keepMounted?: boolean; className?: string }) {
  return (
    <TabsPrimitive.Panel value={props.value} keepMounted={props.keepMounted} className={cn("min-w-0 outline-none", props.className)}>
      {props.children}
    </TabsPrimitive.Panel>
  );
}
