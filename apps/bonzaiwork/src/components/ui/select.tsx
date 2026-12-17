import type { ReactNode } from "react";
import { Select as SelectPrimitive } from "@base-ui/react/select";
import { Check, ChevronDown } from "lucide-react";

import { cn } from "~/lib/cn";

export type SelectItem = { value: string; label: string; hint?: string | null; disabled?: boolean };

/**
 * A single choice from a short list. `pill` is the quiet composer variant
 * (DESIGN.md T5: model and run-mode as quiet pills).
 */
export function Select(props: {
  value: string | null;
  onValueChange: (value: string) => void;
  items: SelectItem[];
  label: string;
  placeholder?: string;
  variant?: "field" | "pill";
  icon?: ReactNode;
  disabled?: boolean;
  className?: string;
  id?: string;
}) {
  const labels = Object.fromEntries(props.items.map((item) => [item.value, item.label]));
  return (
    <SelectPrimitive.Root
      value={props.value}
      items={labels}
      onValueChange={(value) => {
        if (typeof value === "string") props.onValueChange(value);
      }}
      disabled={props.disabled}
    >
      <SelectPrimitive.Trigger
        id={props.id}
        aria-label={props.label}
        className={cn(
          "inline-flex min-w-0 items-center gap-1.5 text-sm outline-none transition-colors duration-150 disabled:opacity-45 [&_svg]:size-4 [&_svg]:shrink-0",
          props.variant === "pill"
            ? "h-7 max-w-[14rem] rounded-full px-2.5 text-muted-foreground hover:bg-hover hover:text-foreground data-[popup-open]:bg-hover pointer-coarse:h-11 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
            : "h-[34px] w-full justify-between rounded-full border border-control-line bg-input-bg px-3.5 hover:border-control-line-hover focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2 pointer-coarse:h-11",
          props.className,
        )}
      >
        {props.icon}
        <SelectPrimitive.Value className="min-w-0 truncate data-[placeholder]:text-subtle-foreground" placeholder={props.placeholder} />
        <SelectPrimitive.Icon className="text-subtle-foreground">
          <ChevronDown className="size-3.5!" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Positioner className="z-50 outline-none" sideOffset={4} alignItemWithTrigger={false} collisionPadding={8}>
          <SelectPrimitive.Popup className="max-h-[var(--available-height)] min-w-[max(var(--anchor-width),12rem)] max-w-[var(--available-width)] overflow-y-auto rounded-[12px] bg-popover p-1.5 text-ink shadow-popover outline-none transition-[opacity,transform] duration-[180ms] ease-panel data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0 data-[ending-style]:opacity-0 data-[ending-style]:duration-75">
            <SelectPrimitive.List>
              {props.items.map((item) => (
                <SelectPrimitive.Item
                  key={item.value}
                  value={item.value}
                  disabled={item.disabled}
                  className="flex min-h-[34px] cursor-default select-none items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-[13px] font-medium text-ink outline-none data-[highlighted]:bg-field data-[disabled]:opacity-45 pointer-coarse:min-h-10"
                >
                  <span className="flex min-w-0 flex-1 flex-col">
                    <SelectPrimitive.ItemText className="truncate">{item.label}</SelectPrimitive.ItemText>
                    {item.hint ? <span className="truncate text-caption text-ink-muted">{item.hint}</span> : null}
                  </span>
                  <SelectPrimitive.ItemIndicator>
                    <Check className="size-[14px] text-accent" />
                  </SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.List>
          </SelectPrimitive.Popup>
        </SelectPrimitive.Positioner>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
