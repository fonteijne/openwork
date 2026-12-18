import { forwardRef, type ButtonHTMLAttributes } from "react";

import { cn } from "~/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "quiet" | "link";
export type ButtonSize = "sm" | "md" | "lg" | "icon-sm" | "icon" | "icon-lg" | "icon-xl";

/*
 * The design system's Button (design-system/components/Button): one primary per card or view, secondary for the
 * alternatives, ghost for the quiet escape (Deny, Undo: it turns red on hover), quiet for 28px text actions (Copy,
 * Download). Every button is a pill; hover is neutral, only the primary lifts 1px; presses scale a little.
 */
/**
 * Every text link: neutral ink with an underline. Blue is earned (design-system README): it marks the selection, what
 * runs, the focus ring and the one primary button, never a link.
 */
export const TEXT_LINK = "font-medium text-foreground underline underline-offset-2";

const VARIANTS: Record<ButtonVariant, string> = {
  // The gradient is a background image: disabled clears it before the flat disabled fill.
  primary:
    "bg-cta text-on-accent shadow-cta hover:bg-cta-hover hover:-translate-y-px active:translate-y-0 disabled:translate-y-0 disabled:bg-none disabled:bg-cta-disabled disabled:text-cta-disabled-ink disabled:shadow-none disabled:opacity-100",
  secondary: "border border-control-line bg-control text-ink shadow-control hover:border-control-line-hover hover:bg-none hover:bg-control-hover",
  // v2's outlined pill and circle (composer +, mic, pills): the design system's canvas control, same as secondary.
  outline: "border border-control-line bg-control text-ink shadow-control hover:border-control-line-hover hover:bg-none hover:bg-control-hover",
  ghost: "text-ink-muted hover:bg-danger-soft hover:text-danger",
  quiet: "text-ink-muted hover:bg-field hover:text-ink",
  // A text action with no fill, height or side padding, whatever the size; it comes after the size classes.
  link: `h-auto min-h-0 rounded-sm bg-transparent px-0 active:scale-100 pointer-coarse:h-auto ${TEXT_LINK}`,
};

/* Two heights: 34px in cards and views, 28px for compact and inline buttons. Icon buttons are 28px or 32px. */
const SIZES: Record<ButtonSize, string> = {
  sm: "h-7 gap-1.5 rounded-full px-3 text-label pointer-coarse:h-11",
  md: "h-[34px] gap-1.5 rounded-full px-4 text-control pointer-coarse:h-11",
  lg: "h-[34px] gap-2 rounded-full px-[18px] text-control pointer-coarse:h-11",
  "icon-sm": "size-7 rounded-full pointer-coarse:size-11 [&_svg]:size-[15px]",
  icon: "size-8 rounded-full pointer-coarse:size-11 [&_svg]:size-[15px]",
  "icon-lg": "size-8 rounded-full pointer-coarse:size-11 [&_svg]:size-[15px]",
  // The composer's +, mic and send: 32px like every composer control.
  "icon-xl": "size-8 rounded-full pointer-coarse:size-11 [&_svg]:size-[15px]",
};

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize };

/** The one button (design system Button). Icons inside are 13–15px at a stroke near 1.9. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = "secondary", size = "md", type = "button", ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      data-variant={variant}
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap transition-[background-color,color,border-color,box-shadow,transform,filter] duration-150 ease-spring active:scale-[0.96] disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-[13px] [&_svg]:shrink-0 [&_svg]:stroke-[1.9]",
        SIZES[size],
        VARIANTS[variant],
        className,
      )}
      {...props}
    />
  );
});
