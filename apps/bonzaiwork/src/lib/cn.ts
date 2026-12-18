import { extendTailwindMerge } from "tailwind-merge";

type ClassValue = string | false | null | undefined;

/**
 * The design system's type scale (styles.css) as font sizes, so `text-nav` and a text color in one list both stay;
 * without this tailwind-merge reads an unknown `text-*` as a color and drops one of them.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["micro", "kicker", "caption", "label", "control", "nav", "card-title", "h4", "prompt", "body", "h3", "lead", "panel-body", "panel-h1", "h2", "page-h2", "h1", "display"],
      radius: ["tag", "row", "card", "shell", "input", "composer", "window", "dialog"],
      shadow: ["card", "shell", "popover", "float", "control", "active-nav", "dock", "cta", "starter", "starter-hover", "stuck", "focus"],
    },
  },
});

/** Joins class names; later Tailwind utilities win over earlier ones. */
export function cn(...values: ClassValue[]): string {
  return twMerge(values.filter(Boolean).join(" "));
}
