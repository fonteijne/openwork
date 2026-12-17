import { forwardRef, type ButtonHTMLAttributes } from "react";

import { cn } from "~/lib/cn";

/**
 * The design system's IconButton (design-system/components/IconButton): `canvas` is the 32px bordered circle on
 * the white workspace (headers, side panel, composer); `chrome` the 28px transparent square on the off-white
 * shell (sidebar, window bar). The label is required and is the accessible name; wrap it in a Tooltip for the
 * hover hint. A pressed canvas button gets a calm blue tint, never a heavy ring.
 */
export type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label"> & {
  label: string;
  variant?: "canvas" | "chrome";
  pressed?: boolean;
};

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, variant = "canvas", pressed, className, type = "button", ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      aria-pressed={pressed}
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center text-ink-muted transition-[background-color,color,border-color,box-shadow,transform] duration-150 ease-spring active:scale-[0.94] disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-[15px] [&_svg]:shrink-0 [&_svg]:stroke-[1.85] pointer-coarse:size-11",
        variant === "canvas"
          ? "size-8 rounded-full border border-control-line bg-control shadow-control hover:border-control-line-hover hover:text-ink data-[popup-open]:text-ink"
          : "size-7 rounded-[8px] hover:bg-shell-hover hover:text-ink data-[popup-open]:bg-shell-hover data-[popup-open]:text-ink",
        pressed && (variant === "canvas" ? "border-hover-line bg-none bg-accent-soft text-accent hover:text-accent" : "bg-shell-hover text-ink"),
        className,
      )}
      {...props}
    />
  );
});
