import { useId, type ReactNode } from "react";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { Lock } from "lucide-react";

import { cn } from "~/lib/cn";

import { Tooltip } from "./tooltip";

export type ChoicePillItem<V extends string> = {
  value: V;
  label: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
  /**
   * Why this choice is not available yet (P4: presence with a lock beats absence). Implies
   * `disabled`; the pill shows a lock, the reason is its tooltip and its accessible description.
   */
  lockedReason?: string;
};

/**
 * One choice as separate pills (UI v2, "Alleen jij" / "Delen met team"). Base UI RadioGroup: one
 * tab stop, arrows move the choice, `role="radio"` + `aria-checked` from the primitive (P5). The
 * selected pill is stone with a dark ring and a filled dot; the others carry a hairline ring. In dark
 * the fill is one stone step higher: stone-3 would equal the dialog surface there.
 */
export function ChoicePills<V extends string>(props: {
  value: V;
  onValueChange: (value: V) => void;
  items: readonly ChoicePillItem<V>[];
  /** Names the group for assistive tech ("Zichtbaarheid"); usually the visible field label. */
  label?: string;
  /** Points at a visible label instead of `label`. */
  labelledBy?: string;
  disabled?: boolean;
  /** `md` h-8 pills in rows and settings; `lg` (default) 48px pills beside `Input size="lg"` (sketch 05). */
  size?: "md" | "lg";
  className?: string;
}) {
  const isItem = (value: unknown): value is V => props.items.some((item) => item.value === value);
  const size = props.size ?? "lg";
  return (
    <RadioGroup
      value={props.value}
      onValueChange={(value) => {
        if (isItem(value)) props.onValueChange(value);
      }}
      aria-label={props.labelledBy ? undefined : props.label}
      aria-labelledby={props.labelledBy}
      disabled={props.disabled}
      className={cn("flex flex-wrap items-center", size === "lg" ? "gap-3" : "gap-2", props.className)}
    >
      {props.items.map((item) => (
        <ChoicePill key={item.value} item={item} size={size} />
      ))}
    </RadioGroup>
  );
}

function ChoicePill<V extends string>(props: { item: ChoicePillItem<V>; size: "md" | "lg" }) {
  const reasonId = useId();
  const { item } = props;
  const locked = item.lockedReason !== undefined && item.lockedReason !== "";
  const pill = (
    <Radio.Root
      value={item.value}
      disabled={item.disabled || locked}
      aria-describedby={locked ? reasonId : undefined}
      className={cn(
        "inline-flex min-w-0 select-none items-center gap-2 whitespace-nowrap rounded-full font-medium text-foreground ring-1 ring-inset ring-border outline-none transition-[background-color,box-shadow,color] duration-100 hover:bg-hover focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2",
        "data-[checked]:bg-stone-3 data-[checked]:ring-border-strong data-[checked]:hover:bg-stone-3 dark:data-[checked]:bg-stone-4 dark:data-[checked]:hover:bg-stone-4",
        "data-[disabled]:cursor-not-allowed data-[disabled]:text-muted-foreground data-[disabled]:hover:bg-transparent",
        "[&_svg]:size-4 [&_svg]:shrink-0",
        props.size === "lg" ? "h-12 gap-2.5 px-6 text-lg" : "h-8 px-3.5 text-sm pointer-coarse:h-11",
      )}
    >
      <Radio.Indicator className={cn("shrink-0 rounded-full bg-foreground", props.size === "lg" ? "size-2.5" : "size-2")} />
      {item.icon}
      <span className="truncate">{item.label}</span>
      {locked ? (
        <>
          <Lock aria-hidden="true" />
          <span id={reasonId} className="sr-only">
            {item.lockedReason}
          </span>
        </>
      ) : null}
    </Radio.Root>
  );
  if (!locked) return pill;
  // A disabled radio takes no focus; the wrapper carries the hover tooltip, the description carries it for screen readers.
  return (
    <Tooltip label={item.lockedReason}>
      <span className="inline-flex min-w-0">{pill}</span>
    </Tooltip>
  );
}
