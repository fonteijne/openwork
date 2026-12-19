import { cn } from "~/lib/cn";

/** Dutch name particles ("van", "de", "van der"): initials skip them, so "Voorbeeld de Persoon" is "VP". */
const PARTICLES = new Set(["van", "de", "der", "den", "het", "ten", "ter", "te", "op", "in", "'t", "'s", "von", "da", "di", "du", "la", "le"]);

/**
 * Up to two initials: the first letter of the first and of the last name part. An e-mail address
 * counts by its local part ("voor.beeld@…" is "VB"); an empty name gives "?".
 */
export function initials(name: string): string {
  const base = name.includes("@") ? (name.split("@")[0] ?? "") : name;
  const words = base
    .split(/[\s._-]+/)
    .map((word) => word.trim())
    .filter((word) => /\p{L}|\p{N}/u.test(word));
  const parts = words.filter((word, index) => index === 0 || !PARTICLES.has(word.toLocaleLowerCase("nl")));
  const first = parts[0];
  if (!first) return "?";
  const letter = (word: string) => (Array.from(word.replace(/^[^\p{L}\p{N}]+/u, ""))[0] ?? "").toLocaleUpperCase("nl");
  const last = parts.length > 1 ? parts[parts.length - 1] : undefined;
  return letter(first) + (last ? letter(last) : "");
}

/**
 * A person as an initials circle (UI v2: sidebar user row, Leden). Decorative by default, because the
 * name is written next to it; pass `label` when the circle stands alone.
 */
export function Avatar(props: { name: string; size?: "sm" | "md"; label?: string; className?: string }) {
  return (
    <span
      role={props.label ? "img" : undefined}
      aria-label={props.label}
      aria-hidden={props.label ? undefined : true}
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center rounded-full bg-avatar font-bold leading-none text-ink",
        // The design system's profile avatar: 26px beige circle, 10.5px initials.
        props.size === "sm" ? "size-6 text-[0.625rem]" : "size-[26px] text-[10.5px]",
        props.className,
      )}
    >
      {initials(props.name)}
    </span>
  );
}
