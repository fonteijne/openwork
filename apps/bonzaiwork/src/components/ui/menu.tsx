import { cloneElement, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ChevronRight } from "lucide-react";

import { cn } from "~/lib/cn";
import { useIdleReady } from "~/lib/idle";
import { lazyModule, useModule } from "~/lib/lazy-module";

// The design system's Menu: a 242px opaque white floating list, 12px corners, the float shadow (design-system/components/Menu).
const POPUP =
  "max-h-[var(--available-height)] min-w-[242px] max-w-[var(--available-width)] overflow-y-auto rounded-[12px] bg-popover p-1.5 text-ink shadow-popover outline-none origin-[var(--transform-origin)] transition-[opacity,transform] duration-[180ms] ease-panel data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0 data-[ending-style]:opacity-0 data-[ending-style]:duration-75";
// Rows: 13px 500 ink, 8px corners, the field fill on hover, icons muted at 14px.
const ITEM =
  "flex min-h-[34px] cursor-default select-none items-center gap-[9px] rounded-[8px] px-2.5 py-2 text-[13px] font-medium text-ink outline-none transition-colors duration-[120ms] data-[highlighted]:bg-field data-[disabled]:opacity-45 pointer-coarse:min-h-10 [&_svg]:size-[14px] [&_svg]:shrink-0 [&_svg]:text-ink-muted";

/** Base UI's menu, off the first load. Items only render inside an open menu, so after it arrived. */
const primitives = lazyModule(() => import("@base-ui/react/menu").then((module) => module.Menu));

/**
 * Menus portal out of the layout, anchor to their trigger and fit the window
 * (DESIGN.md S7). Lists put a menu on every row, and each closed menu still
 * costs a popup store: the trigger starts as the plain button and becomes the
 * real menu in idle time, one menu at a time, or at once when clicked.
 */
export function Menu(props: { trigger: React.ReactElement<Record<string, unknown>>; children: ReactNode; align?: "start" | "center" | "end"; side?: "top" | "bottom" | "left" | "right" }) {
  const idle = useIdleReady();
  const [clicked, setClicked] = useState(false);
  const MenuPrimitive = useModule(primitives, idle || clicked);
  const focused = useRef(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const live = MenuPrimitive !== null;

  useLayoutEffect(() => {
    // The plain button had focus when the real trigger replaced it: keep focus where it was.
    if (live && focused.current && !clicked) trigger.current?.focus();
  }, [live, clicked]);

  if (!MenuPrimitive) {
    return cloneElement(props.trigger, {
      "aria-haspopup": "menu",
      "aria-expanded": false,
      onClick: () => setClicked(true),
      onFocus: () => {
        focused.current = true;
      },
      onBlur: () => {
        focused.current = false;
      },
    });
  }

  return (
    <MenuPrimitive.Root defaultOpen={clicked}>
      <MenuPrimitive.Trigger ref={trigger} render={props.trigger} />
      <MenuPrimitive.Portal>
        <MenuPrimitive.Positioner className="z-50 outline-none" sideOffset={4} align={props.align ?? "start"} side={props.side ?? "bottom"} collisionPadding={8}>
          <MenuPrimitive.Popup className={POPUP}>{props.children}</MenuPrimitive.Popup>
        </MenuPrimitive.Positioner>
      </MenuPrimitive.Portal>
    </MenuPrimitive.Root>
  );
}

/**
 * `reason`: why an item is off, in readable ink and wrapping, under its label (P4, V1): only the label is dimmed,
 * never the reason, which is what the person needs to read.
 */
export function MenuItem(props: { icon?: ReactNode; children: ReactNode; onClick?: () => void; danger?: boolean; disabled?: boolean; shortcut?: string; checked?: boolean; reason?: ReactNode }) {
  const MenuPrimitive = primitives.get();
  if (!MenuPrimitive) return null;
  return (
    <MenuPrimitive.Item
      className={cn(
        ITEM,
        // A reason is a second line: the item grows, and only the label dims, never the reason.
        props.reason !== undefined && "h-auto items-start py-1.5 pointer-coarse:h-auto data-[disabled]:opacity-100 [&_svg]:mt-0.5",
        props.danger && "text-danger [&_svg]:text-danger",
      )}
      onClick={props.onClick}
      disabled={props.disabled}
    >
      {props.checked !== undefined ? (
        <span aria-hidden="true" className="w-3.5 shrink-0 text-center text-[13px] font-bold text-accent">
          {props.checked ? "✓" : ""}
        </span>
      ) : null}
      {props.icon}
      {props.reason !== undefined ? (
        <span className="flex min-w-0 max-w-80 flex-1 flex-col gap-0.5">
          <span className={cn(props.disabled && "opacity-55")}>{props.children}</span>
          <span className="text-caption text-ink-muted">{props.reason}</span>
        </span>
      ) : (
        <span className="min-w-0 flex-1 truncate">{props.children}</span>
      )}
      {props.shortcut ? <kbd className="font-sans text-micro text-ink-kicker">{props.shortcut}</kbd> : null}
    </MenuPrimitive.Item>
  );
}

export function MenuSeparator() {
  const MenuPrimitive = primitives.get();
  if (!MenuPrimitive) return null;
  return <MenuPrimitive.Separator className="mx-1.5 my-1 h-px bg-hairline" />;
}

export function MenuLabel(props: { children: ReactNode }) {
  const MenuPrimitive = primitives.get();
  if (!MenuPrimitive) return null;
  return (
    <MenuPrimitive.Group>
      <MenuPrimitive.GroupLabel className="section-label px-2.5 pt-2 pb-1">{props.children}</MenuPrimitive.GroupLabel>
    </MenuPrimitive.Group>
  );
}

export function SubMenu(props: { icon?: ReactNode; label: ReactNode; children: ReactNode }) {
  const MenuPrimitive = primitives.get();
  if (!MenuPrimitive) return null;
  return (
    <MenuPrimitive.SubmenuRoot>
      <MenuPrimitive.SubmenuTrigger className={cn(ITEM, "data-[popup-open]:bg-field")}>
        {props.icon}
        <span className="min-w-0 flex-1 truncate">{props.label}</span>
        <ChevronRight />
      </MenuPrimitive.SubmenuTrigger>
      <MenuPrimitive.Portal>
        {/* Submenus open to the left (design-system/components/Menu): the session menu hangs under its button at the right edge. */}
        <MenuPrimitive.Positioner className="z-50 outline-none" side="inline-start" sideOffset={8} alignOffset={-6} collisionPadding={8}>
          <MenuPrimitive.Popup className={cn(POPUP, "min-w-56")}>{props.children}</MenuPrimitive.Popup>
        </MenuPrimitive.Positioner>
      </MenuPrimitive.Portal>
    </MenuPrimitive.SubmenuRoot>
  );
}
