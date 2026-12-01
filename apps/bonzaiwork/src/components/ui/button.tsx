import { forwardRef, type ButtonHTMLAttributes } from "react";

import { cn } from "~/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "quiet" | "link";
export type ButtonSize = "sm" | "md" | "lg" | "icon-sm" | "icon" | "icon-lg" | "icon-xl";

const VARIANTS: Record<ButtonVariant, string> = {
  // Disabled primary is quiet ink on muted, not faded brand (brief §11: lavender is no longer "disabled"). On dark the
  // fill is a translucent step, so it still shows on a popover (muted and popover are the same ink there).
  primary: "bg-primary text-primary-foreground hover:bg-primary-hover disabled:bg-muted disabled:text-subtle-foreground disabled:opacity-100 dark:disabled:bg-active",
  secondary: "bg-transparent text-foreground ring-1 ring-inset ring-border-strong hover:bg-hover",
  // UI v2: the light-ring pill and circle (composer + and mic, project and visibility pills, "Annuleren").
  outline: "bg-transparent text-foreground ring-1 ring-inset ring-border hover:bg-hover",
  ghost: "text-foreground hover:bg-hover",
  quiet: "text-muted-foreground hover:bg-hover hover:text-foreground",
  // AA at 13px: deep red with page-white text on light; solid red with near-black (`ink-1`) on dark (assessment P-6).
  danger: "bg-red-11 text-ink-1 hover:brightness-95 dark:bg-red-9",
  // An electric text action ("Toon document", "Sluit", "Open naast antwoord"): no fill, no height, no side padding,
  // whatever the size. It comes after the size classes, so it wins over their height and padding.
  link: "h-auto min-h-0 rounded-sm bg-transparent px-0 font-semibold text-electric-11 underline-offset-4 hover:underline pointer-coarse:h-auto",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "h-7 gap-1.5 rounded-full px-3 text-xs pointer-coarse:h-11",
  md: "h-8 gap-1.5 rounded-full px-3.5 text-sm pointer-coarse:h-11",
  lg: "h-10 gap-2 rounded-full px-5 text-sm pointer-coarse:h-11",
  "icon-sm": "size-7 rounded-full pointer-coarse:size-11",
  icon: "size-8 rounded-full pointer-coarse:size-11",
  "icon-lg": "size-9 rounded-full pointer-coarse:size-11",
  // The composer's round +, mic and send.
  "icon-xl": "size-10 rounded-full pointer-coarse:size-11",
};

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize };

/** The one button (DESIGN.md P5). Icons inside are 16px (V5). */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = "secondary", size = "md", type = "button", ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap font-medium transition-[background-color,color,box-shadow,filter] duration-150 ease-out disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-4 [&_svg]:shrink-0",
        SIZES[size],
        VARIANTS[variant],
        className,
      )}
      {...props}
    />
  );
});
